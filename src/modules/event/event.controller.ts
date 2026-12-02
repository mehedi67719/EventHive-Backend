
import { Request, Response } from "express";
import { eventService, AppError } from "./event.service.js";

const handleError = (res: Response, error: unknown) => {
    if (error instanceof AppError) {
        return res.status(error.statusCode).json({
            success: false,
            message: error.message
        });
    }

    console.error(error);

    return res.status(500).json({
        success: false,
        message: "Internal Server Error"
    });
};

const getEventId = (req: Request): string => {
    const id = req.params.id;

    return Array.isArray(id) ? id[0] : id;
};

const createEvent = async (req: Request, res: Response) => {
    try {
        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized access"
            });
        }

        const result = await eventService.createEventIntoDb(
            req.body,
            req.user.id
        );

        return res.status(201).json({
            success: true,
            message: "Event created successfully",
            data: result.rows[0]
        });

    } catch (error) {
        return handleError(res, error);
    }
};

const getAllEvent = async (req: Request, res: Response) => {
    try {
        const search = req.query.search;

        if (search !== undefined && typeof search !== "string") {
            throw new AppError(400, "Invalid search query");
        }

        const result = await eventService.getAllEventFromDb(search);

        return res.status(200).json({
            success: true,
            message: "Events retrieved successfully",
            data: result.rows
        });

    } catch (error) {
        return handleError(res, error);
    }
};

const getSingleEvent = async (req: Request, res: Response) => {
    try {
        const result = await eventService.getSingleEvent(getEventId(req));

        return res.status(200).json({
            success: true,
            message: "Event retrieved successfully",
            data: {
                id: result.id,
                title: result.title,
                description: result.description,
                category: result.category,
                date: result.date,
                location: result.location,
                total_seats: result.total_seats,
                available_seats: result.available_seats,
                price: result.price,
                organizer_id: result.organizer_id,
                organizer: {
                    id: result.organizer.id,
                    name: result.organizer.name,
                    email: result.organizer.email
                },
                created_at: result.created_at,
                updated_at: result.updated_at
            }
        });

    } catch (error) {
        return handleError(res, error);
    }
};

const updateEvent = async (req: Request, res: Response) => {
    try {
        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized access"
            });
        }

        const result = await eventService.updateEvent(
            req.body,
            getEventId(req),
            req.user.id
        );

        return res.status(200).json({
            success: true,
            message: "Event updated successfully",
            data: result.rows[0]
        });

    } catch (error) {
        return handleError(res, error);
    }
};

const deleteEvent = async (req: Request, res: Response) => {
    try {
        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized access"
            });
        }

        await eventService.deleteEvent(
            getEventId(req),
            req.user.id
        );

        return res.status(200).json({
            success: true,
            message: "Event deleted successfully",
            data: null
        });

    } catch (error) {
        return handleError(res, error);
    }
};

export const eventController = {
    createEvent,
    getAllEvent,
    getSingleEvent,
    updateEvent,
    deleteEvent
};
