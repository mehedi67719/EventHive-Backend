
import { pool } from "../../DB/index.js";

class AppError extends Error {
    statusCode: number;

    constructor(statusCode: number, message: string) {
        super(message);
        this.statusCode = statusCode;
    }
}

const bookEventTicketIntoDB = async (payload: any, attendeeId: number) => {
    const { event_id, tickets_booked } = payload ?? {};

    if (
        !Number.isSafeInteger(event_id) ||
        event_id <= 0 ||
        !Number.isSafeInteger(tickets_booked) ||
        tickets_booked <= 0
    ) {
        throw new AppError(400, "Invalid event_id or tickets_booked");
    }

    if (!attendeeId || !Number.isSafeInteger(Number(attendeeId))) {
        throw new AppError(401, "Invalid user authentication");
    }

    const connection = await pool.connect();

    try {
        await connection.query("BEGIN");

        const eventResult = await connection.query(
            `SELECT id, organizer_id, date, price, available_seats
             FROM events
             WHERE id = $1
             FOR UPDATE`,
            [event_id]
        );

        const event = eventResult.rows[0];

        if (!event) {
            throw new AppError(404, "Event not found");
        }

        if (Number(event.organizer_id) === Number(attendeeId)) {
            throw new AppError(403, "You cannot book your own event");
        }

        if (new Date(event.date).getTime() <= Date.now()) {
            throw new AppError(400, "This event has already passed");
        }

        if (Number(event.available_seats) < tickets_booked) {
            throw new AppError(400, "Not enough available seats");
        }

        const bookingResult = await connection.query(
            `INSERT INTO bookings
        (event_id, attendee_id, tickets_booked, total_price, status)
     VALUES
        ($1, $2, $3::INTEGER, $4::NUMERIC * $3::INTEGER, 'confirmed')
     RETURNING *`,
            [event_id, attendeeId, tickets_booked, event.price]
        );

        await connection.query(
            `UPDATE events
             SET available_seats = available_seats - $1,
                 updated_at = NOW()
             WHERE id = $2`,
            [tickets_booked, event_id]
        );

        await connection.query("COMMIT");

        return bookingResult.rows[0];
    } catch (error) {
        await connection.query("ROLLBACK");
        throw error;
    } finally {
        connection.release();
    }
};



const getUserBookingFromDB = async (id: number) => {
    if (!id || !Number.isSafeInteger(Number(id))) {
        throw new AppError(401, "Invalid user authentication");
    }

    const result = await pool.query(
        `SELECT
            b.id,
            json_build_object(
                'id', e.id,
                'title', e.title,
                'date', e.date,
                'location', e.location
            ) AS event,
            b.tickets_booked,
            b.total_price,
            b.status,
            b.created_at
        FROM bookings AS b
        INNER JOIN events AS e
            ON b.event_id = e.id
        WHERE b.attendee_id = $1
        ORDER BY b.created_at DESC`,
        [id]
    );

    return result.rows;
};


const cancelBookingFromDB = async (id: string, userId: number) => {
    const bookingId = Number(id);

    if (!Number.isSafeInteger(bookingId) || bookingId <= 0) {
        throw new AppError(400, "Invalid booking id");
    }

    if (!Number.isSafeInteger(Number(userId)) || Number(userId) <= 0) {
        throw new AppError(401, "Invalid user authentication");
    }

    const connection = await pool.connect();

    try {
        await connection.query("BEGIN");

        const bookingResult = await connection.query(
            `SELECT
                b.id,
                b.event_id,
                b.attendee_id,
                b.tickets_booked,
                b.total_price,
                b.status,
                b.created_at,
                e.date AS event_date
            FROM bookings AS b
            INNER JOIN events AS e
                ON b.event_id = e.id
            WHERE b.id = $1
            FOR UPDATE OF b, e`,
            [bookingId]
        );

        const booking = bookingResult.rows[0];

        if (!booking) {
            throw new AppError(404, "Booking not found");
        }

        if (Number(booking.attendee_id) !== Number(userId)) {
            throw new AppError(403, "You are not allowed to cancel this booking");
        }

        if (booking.status === "cancelled") {
            throw new AppError(409, "Booking is already cancelled");
        }

        if (new Date(booking.event_date).getTime() <= Date.now()) {
            throw new AppError(400, "Cannot cancel booking after the event has started");
        }

        const updateBooking = await connection.query(
            `UPDATE bookings
            SET status = 'cancelled',
                updated_at = NOW()
            WHERE id = $1
            RETURNING *`,
            [bookingId]
        );

        await connection.query(
            `UPDATE events
            SET available_seats = available_seats + $1,
                updated_at = NOW()
            WHERE id = $2`,
            [booking.tickets_booked, booking.event_id]
        );

        await connection.query("COMMIT");

        return updateBooking.rows[0];

    } catch (error) {
        await connection.query("ROLLBACK");
        throw error;

    } finally {
        connection.release();
    }
};


export const bookEventService = {
    bookEventTicketIntoDB,
    getUserBookingFromDB,
    cancelBookingFromDB
};

export { AppError };
