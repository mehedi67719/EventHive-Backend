import { pool } from "../../DB/index.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import config from "../../config/index.js";


const registrationUserIntoDB = async (payload: any) => {
    const { name, email, password, role } = payload;
    // console.log(password)
    const hashPassword = await bcrypt.hash(password, 10)
    // console.log(hashPassword)
    const result = await pool.query(`
        INSERT INTO users(name,email,password,role) VALUES ($1,$2,$3,$4) RETURNING *
        `, [name, email, hashPassword, role])
    delete result.rows[0].password
    return result;
}


const loginUserIntoDB=async(payload:{email:string,password:string})=>{

const {email,password}=payload;

// console.log(email,password)

const user=await pool.query(`
    SELECT * FROM users WHERE email=$1
    `,[email])

   if(user.rowCount==0){
    throw new Error("Invalid credentials")
   }

   const matchPassword=await bcrypt.compare(password,user.rows[0].password)

   if(!matchPassword){
    throw new Error ("Invalid credentials")
   }


   const jwtpayload={
    id:user.rows[0].id,
    name:user.rows[0].name,
    email:user.rows[0].email
   }
   const accessTocken=jwt.sign(jwtpayload,config.jwt_secret,{expiresIn:"1d"})

   delete user.rows[0].password

   return {accessTocken , user:user.rows[0]}
}


export const authService = {
    registrationUserIntoDB,
    loginUserIntoDB
}