import { Router } from "express";
import { authController } from "./auth.controller.js";
import auth from "../../middleware/auth.js";



const router = Router()




router.post("/signup", authController.RegistrationUser)
router.post("/login", auth, authController.loginUser)


export const authRoute = router;