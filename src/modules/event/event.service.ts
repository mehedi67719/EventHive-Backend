
import { pool } from "../../DB/index.js";

class AppError extends Error {
    statusCode: number;

    constructor(statusCode: number, message: string) {
        super(message);
        this.statusCode = statusCode;
        this.name = "AppError";
    }
}

const validateEventPayload = (payload: any, isUpdate = false) => {
    if (
        !payload ||
        typeof payload !== "object" ||
        Array.isArray(payload)
    ) {
        throw new AppError(400, "Invalid request body");
    }

    const allowedFields = [
        "title",
        "description",
        "category",
        "date",
        "location",
        "total_seats",
        "price"
    ];

    const fields = Object.keys(payload);

    if (isUpdate && fields.length === 0) {
        throw new AppError(400, "At least one field is required");
    }

    if (fields.some(field => !allowedFields.includes(field))) {
        throw new AppError(400, "Invalid field provided");
    }

    if (!isUpdate) {
        if (allowedFields.some(field =>
            payload[field] === undefined || payload[field] === null
        )) {
            throw new AppError(400, "All event fields are required");
        }
    }

    for (const field of fields) {
        const value = payload[field];

        if (value === null || value === undefined) {
            throw new AppError(400, `${field} cannot be empty`);
        }

        if (["title", "description", "category", "location"].includes(field)) {
            if (typeof value !== "string" || !value.trim()) {
                throw new AppError(400, `Invalid ${field}`);
            }
        }

        if (field === "date") {
            if (
                typeof value !== "string" ||
                value.trim() === "" ||
                !Number.isFinite(Date.parse(value))
            ) {
                throw new AppError(400, "Invalid event date");
            }
        }

        if (field === "total_seats") {
            if (
                typeof value !== "number" ||
                !Number.isSafeInteger(value) ||
                value <= 0
            ) {
                throw new AppError(400, "total_seats must be a positive integer");
            }
        }

        if (field === "price") {
            if (
                (typeof value !== "number" && typeof value !== "string") ||
                value === "" ||
                (typeof value === "string" && value.trim() === "") ||
                !Number.isFinite(Number(value)) ||
                Number(value) < 0
            ) {
                throw new AppError(400, "Invalid event price");
            }
        }
    }
};

const validateId = (id: string) => {
    if (
        typeof id !== "string" ||
        !/^[1-9]\d*$/.test(id) ||
        !Number.isSafeInteger(Number(id))
    ) {
        throw new AppError(400, "Invalid event ID");
    }

    return Number(id);
};

const createEventIntoDb = async (payload: any, organizerId: number) => {
    validateEventPayload(payload);

    const {
        title,
        description,
        category,
        date,
        location,
        total_seats,
        price
    } = payload;

    const result = await pool.query(
        `INSERT INTO events
        (title, description, category, date, location, total_seats, available_seats, price, organizer_id)
        VALUES ($1,$2,$3,$4,$5,$6,$6,$7,$8)
        RETURNING *`,
        [
            title.trim(),
            description.trim(),
            category.trim(),
            date,
            location.trim(),
            total_seats,
            price,
            organizerId
        ]
    );

    return result;
};

const getAllEventFromDb = async (search?: string) => {
    if (search !== undefined && typeof search !== "string") {
        throw new AppError(400, "Invalid search query");
    }

    const searchValue = search?.trim();

    const result = await pool.query(
        `SELECT * FROM events
        WHERE (
            $1::text IS NULL
            OR title ILIKE $1
            OR description ILIKE $1
        )
        ORDER BY created_at DESC`,
        [searchValue ? `%${searchValue}%` : null]
    );

    return result;
};

const getSingleEvent = async (id: string) => {
    const eventId = validateId(id);

    const result = await pool.query(
        `SELECT
            e.*,
            json_build_object(
                'id', u.id,
                'name', u.name,
                'email', u.email
            ) AS organizer
        FROM events e
        JOIN users u ON e.organizer_id = u.id
        WHERE e.id = $1`,
        [eventId]
    );

    if (result.rows.length === 0) {
        throw new AppError(404, "Event not found");
    }

    return result.rows[0];
};

const updateEvent = async (
    payload: any,
    id: string,
    organizerId: number
) => {
    validateEventPayload(payload, true);

    const eventId = validateId(id);
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const event = await client.query(
            `SELECT * FROM events WHERE id = $1 FOR UPDATE`,
            [eventId]
        );

        if (event.rowCount === 0) {
            throw new AppError(404, "Event not found");
        }

        if (Number(event.rows[0].organizer_id) !== organizerId) {
            throw new AppError(403, "You are not the owner of this event");
        }

        const fields = Object.keys(payload);
        const values: any[] = [];
        const setParts: string[] = [];

        for (const field of fields) {
            if (field === "total_seats") {
                continue;
            }

            const value = payload[field];

            values.push(
                typeof value === "string" &&
                ["title", "description", "category", "location"].includes(field)
                    ? value.trim()
                    : value
            );

            setParts.push(`${field} = $${values.length}`);
        }

        if (payload.total_seats !== undefined) {
            const soldResult = await client.query(
                `SELECT COALESCE(SUM(tickets_booked), 0) AS sold
                FROM bookings
                WHERE event_id = $1
                AND status = 'confirmed'`,
                [eventId]
            );

            const sold = Number(soldResult.rows[0].sold);
            const availableSeats = payload.total_seats - sold;

            if (availableSeats < 0) {
                throw new AppError(
                    400,
                    "Total seats cannot be less than confirmed tickets sold"
                );
            }

            values.push(payload.total_seats);
            setParts.push(`total_seats = $${values.length}`);

            values.push(availableSeats);
            setParts.push(`available_seats = $${values.length}`);
        }

        values.push(eventId);

        const result = await client.query(
            `UPDATE events
            SET ${setParts.join(", ")}, updated_at = NOW()
            WHERE id = $${values.length}
            RETURNING *`,
            values
        );

        await client.query("COMMIT");

        return result;

    } catch (error) {
        try {
            await client.query("ROLLBACK");
        } catch (rollbackError) {
            console.error("Transaction rollback failed:", rollbackError);
        }

        throw error;

    } finally {
        client.release();
    }
};

const deleteEvent = async (id: string, organizerId: number) => {
    const eventId = validateId(id);
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const event = await client.query(
            `SELECT * FROM events WHERE id = $1 FOR UPDATE`,
            [eventId]
        );

        if (event.rowCount === 0) {
            throw new AppError(404, "Event not found");
        }

        if (Number(event.rows[0].organizer_id) !== organizerId) {
            throw new AppError(403, "You are not the owner of this event");
        }

        const booking = await client.query(
            `SELECT EXISTS (
                SELECT 1
                FROM bookings
                WHERE event_id = $1
                AND status = 'confirmed'
            ) AS has_confirmed_booking`,
            [eventId]
        );

        if (booking.rows[0].has_confirmed_booking) {
            throw new AppError(
                400,
                "Cannot delete event with confirmed bookings"
            );
        }

        await client.query(
            `DELETE FROM events WHERE id = $1`,
            [eventId]
        );

        await client.query("COMMIT");

        return true;

    } catch (error) {
        try {
            await client.query("ROLLBACK");
        } catch (rollbackError) {
            console.error("Transaction rollback failed:", rollbackError);
        }

        throw error;

    } finally {
        client.release();
    }
};

export const eventService = {
    createEventIntoDb,
    getAllEventFromDb,
    getSingleEvent,
    updateEvent,
    deleteEvent
};

export { AppError };
