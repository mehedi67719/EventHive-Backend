import { Router } from "express";
import { eventController } from "./event.controller.js";
import auth from "../../middleware/auth.js";

const router = Router()

router.post("/", auth, eventController.createEvent)
router.get("/", eventController.getAllEvent)
router.get("/:id", eventController.getSingleEvent)
router.put("/:id",eventController.updateEvent)
router.delete("/:id",eventController.deleteEvent)

export const eventRoute = router