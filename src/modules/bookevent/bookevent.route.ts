import { Router } from "express";
import { bookEventController } from "./bookevent.controller.js";
import auth from "../../middleware/auth.js";

const router=Router()


router.post("/",auth("attendee","organizer") ,bookEventController.bookEventTickets)
router.get("/",auth(),bookEventController.getUserBookings)
router.patch("/:id/cancel",auth(),bookEventController.cancelBooking)


export const evenBookRouter=router