
import { Request, Response } from "express";
import { bookEventService } from "./bookevent.service.js";


const bookEventTickets = async (req: Request, res: Response) => {
    try {

        const result = await bookEventService.bookEventTicketIntoDB(
            req.body,
            req.user?.id
        );

        res.status(201).json({
            success: true,
            message: "Tickets booked successfully",
            data: result
        });
    } catch (error: any) {
        res.status(error.statusCode || 500).json({
            success: false,
            message: error.message || "Internal Server Error"
        });
    }
};



const getUserBookings = async (req: Request, res: Response) => {
    try {
        const result = await bookEventService.getUserBookingFromDB(
            req.user?.id
        );

        res.status(200).json({
            success: true,
            message: "Bookings retrieved successfully",
            data: result
        });
    } catch (error: any) {
        res.status(error.statusCode || 500).json({
            success: false,
            message: error.message || "Internal Server Error"
        });
    }
};


const cancelBooking = async (req: Request, res: Response) => {
    try {

        const bookingId = Array.isArray(req.params.id)
            ? req.params.id[0]
            : req.params.id;


        const result = await bookEventService.cancelBookingFromDB(
            bookingId,
            req.user?.id
        );

        res.status(200).json({
            success: true,
            message: "Booking cancelled successfully",
            data: result
        });
    } catch (error: any) {
        res.status(error.statusCode || 500).json({
            success: false,
            message: error.message || "Internal Server Error"
        });
    }
};

export const bookEventController = {
    bookEventTickets,
    getUserBookings,
    cancelBooking
};
