import { NextFunction, Request, Response } from "express"
import jwt, { JwtPayload } from "jsonwebtoken"
import config from "../config/index.js";
import { pool } from "../DB/index.js";

const auth = async (req: Request, res: Response, next: NextFunction) => {
    // console.log("This is protected route !")
    // console.log(req.headers.authorization)

    const token = req.headers.authorization;

    if (!token) {
        res.status(401).json({
            success: false,
            message: "Unatuhroize access"
        })
    }


    const decode = jwt.verify(token as string, config.jwt_secret) as JwtPayload;

    // console.log(decode)

    const user = await pool.query(`
        SELECT * FROM users WHERE email=$1
        `, [decode.email])
    // console.log(user.rows[0])

    if(user.rowCount===0){
        // throw new Error ("Invalid credentials")

        res.status(404).json({
            success:false,
            message:"User not found"
        })
    }

    req.user=decode;

    // console.log(req)

    next()
}

export default auth