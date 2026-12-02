import { pool } from "../../DB/index.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import config from "../../config/index.js";
import { SignOptions } from "jsonwebtoken";
import type { StringValue } from "ms";


const registrationUserIntoDB = async (payload: any) => {
    const { name, email, password, role } = payload;
    // console.log(password)
    const hashPassword = await bcrypt.hash(password, 10)
    // console.log(hashPassword)
    const result = await pool.query(`
        INSERT INTO users(name,email,password,role) VALUES ($1,$2,$3,COALESCE($4, 'attendee')) RETURNING *
        `, [name, email, hashPassword, role])
    delete result.rows[0].password
    return result;
}



const loginUserIntoDB = async (payload: { email: string; password: string }) => {

    const { email, password } = payload;

    const user = await pool.query(
        `SELECT * FROM users WHERE email=$1`,
        [email]
    );


    if (user.rowCount === 0) {
        throw new Error("Invalid email or password");
    }


    const matchPassword = await bcrypt.compare(
        password,
        user.rows[0].password
    );

    if (!matchPassword) {
        throw new Error("Invalid email or password");
    }


    const jwtpayload = {
        id: user.rows[0].id,
        role: user.rows[0].role
    };


    const options: SignOptions = {
        expiresIn: config.jwt_expires_in as StringValue
    };

    const token = jwt.sign(
        jwtpayload,
        config.jwt_secret,
        options
    );


   const {
    password: _,
    created_at: __,
    updated_at: ___,
    ...userData
} = user.rows[0];

    return {
        token,
        user: userData
    };
};


export const authService = {
    registrationUserIntoDB,
    loginUserIntoDB
}