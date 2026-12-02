
import { NextFunction, Request, Response } from "express";
import jwt, { JwtPayload } from "jsonwebtoken";
import config from "../config/index.js";
import { pool } from "../DB/index.js";

type roleType = "attendee" | "organizer";

interface AuthPayload extends JwtPayload {
    id: number;
    role: roleType;
}

const isValidRole = (role: unknown): role is roleType => {
    return role === "attendee" || role === "organizer";
};

const auth = (...roles: roleType[]) => {

    return async (req: Request, res: Response, next: NextFunction) => {

        try {


            const authHeader = req.headers.authorization;

            if (!authHeader) {
                return res.status(401).json({
                    success: false,
                    message: "Unauthorized access"
                });
            }


            let token: string;

            const bearerMatch = authHeader.match(/^Bearer\s+(\S+)$/i);

            if (bearerMatch) {
                token = bearerMatch[1];
            } else if (!/\s/.test(authHeader)) {
                token = authHeader;
            } else {
                return res.status(401).json({
                    success: false,
                    message: "Invalid token"
                });
            }


            let decoded: AuthPayload;

            try {
                const verified = jwt.verify(
                    token,
                    config.jwt_secret
                );

                if (typeof verified === "string") {
                    throw new Error("Invalid token payload");
                }

                decoded = verified as AuthPayload;

            } catch (error) {
                return res.status(401).json({
                    success: false,
                    message: "Invalid or expired token"
                });
            }


            if (
                typeof decoded.id !== "number" ||
                !Number.isInteger(decoded.id) ||
                decoded.id <= 0 ||
                !isValidRole(decoded.role)
            ) {
                return res.status(401).json({
                    success: false,
                    message: "Invalid token payload"
                });
            }


            const user = await pool.query(
                `SELECT id, role FROM users WHERE id=$1`,
                [decoded.id]
            );

            if (user.rowCount === 0) {
                return res.status(401).json({
                    success: false,
                    message: "Invalid user"
                });
            }


            const userRole = user.rows[0].role;

            if (!isValidRole(userRole) || userRole !== decoded.role) {
                return res.status(401).json({
                    success: false,
                    message: "Invalid token"
                });
            }


            if (roles.length && !roles.includes(decoded.role)) {
                return res.status(403).json({
                    success: false,
                    message: "Forbidden access"
                });
            }


            req.user = {
                id: decoded.id,
                role: decoded.role
            };

            return next();

        } catch (error) {


            return next(error);

        }

    };

};

export default auth;
