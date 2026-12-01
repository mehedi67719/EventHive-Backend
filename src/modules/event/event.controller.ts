import { Request, Response } from "express";
import { eventService } from "./event.service.js";

const createEvent = async (req: Request, res: Response) => {
    try {
        const result = await eventService.createEventIntoDb(req.body, req.user);

        res.status(200).json({
            success: true,
            message: "event create successfull",
            data: result.rows[0]
        })

    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error?.message,
            error: error

        })
    }
}

const getAllEvent = async (req: Request, res: Response) => {
    try {

        const result = await eventService.getAllEventFromDb();

        res.status(200).json({
            success: true,
            message: "All events fetch successfull",
            data: result.rows
        })

    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error?.message,
            error: error
        })
    }
}


const getSingleEvent = async (req: Request, res: Response) => {
    try {
        const result = await eventService.getSingleEvent(req.params.id)

        res.status(200).json({
            success: true,
            message: "event fetch successfull",
            data: result.rows[0]
        })
    }
    catch (error: any) {
        res.status(500).json({
            success: false,
            message: error?.message,
            error: error
        })
    }
}


const updateEvent = async (req: Request, res: Response) => {
    try {
        const result = await eventService.updateEvent(req.body, req.params.id)

        res.status(200).json({
            success: true,
            message: "event update successfull",
            data: result.rows[0]
        })

    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error?.message,
            error: error
        })
    }
}

const deleteEvent = async (req: Request, res: Response) => {
    try {
        const result=await eventService.deleteEvent(req.params.id)

        res.status(200).json({
            success:true,
            message:"event delete successfull",
        })
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error?.message,
            error:error
        })

    }
}


export const eventController = {
    createEvent,
    getAllEvent,
    getSingleEvent,
    updateEvent,
    deleteEvent
}