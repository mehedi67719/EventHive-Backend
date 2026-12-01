import { Request, Response } from "express";
import { authService } from "./auth.service.js";

const RegistrationUser=async (req: Request, res: Response) => {
    try {
      
const result=await authService.registrationUserIntoDB(req.body)
        res.status(201).json({
            success: true,
            message: "User registered successfully",
            data: result.rows[0]
        })
    }catch(error:any){
        res.status(400).json({
            success:false,
            message:error?.message,
            error:error

        })
    }
}

const loginUser=async(req:Request,res:Response)=>{
try{

    console.log(req.user)
    const result=await authService.loginUserIntoDB(req.body)

    res.status(200).json({
        success:true,
        message:"user login successfully",
        data:result
    })


}catch(error:any){
    res.status(500).json({
        success:false,
        message:error?.message,
        error:error
    })
}
}


export const authController={
    RegistrationUser,
    loginUser
}