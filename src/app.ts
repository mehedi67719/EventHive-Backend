import express, { Request, Response } from "express";
import { authRoute } from "./modules/auth/auth.route.js";
import { eventRoute } from "./modules/event/event.route.js";
import logger from "./middleware/logger.js";
import { evenBookRouter } from "./modules/bookevent/bookevent.route.js";
import globalErrorHandler from "./middleware/globalerrorHandler.js";
import cors from "cors"
const app = express();
app.use(cors())



app.use(express.json());
app.use(express.text());
app.use(express.urlencoded({ extended: true }));
app.use(logger);






app.use("/api/v1/auth/",authRoute)
app.use("/api/v1/events/",eventRoute)
app.use("/api/v1/bookings",evenBookRouter)










app.get("/", (req: Request, res: Response) => {
    // console.log(req)
    res.send("Server is running!");
});



app.use(globalErrorHandler)


export default app