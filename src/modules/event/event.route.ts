
import { Router } from "express";
import { eventController } from "./event.controller.js";
import auth from "../../middleware/auth.js";

const router = Router();

router.post("/", auth("organizer"), eventController.createEvent);

router.get("/", eventController.getAllEvent);

router.get("/:id", eventController.getSingleEvent);

router.patch("/:id", auth("organizer"), eventController.updateEvent);

router.delete("/:id", auth("organizer"), eventController.deleteEvent);

export const eventRoute = router;
