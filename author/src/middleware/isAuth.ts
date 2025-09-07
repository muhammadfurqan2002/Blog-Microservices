import { NextFunction, Request,Response } from "express";
import jwt, { JwtPayload } from "jsonwebtoken";

interface IUser extends Document{
    _id: string;
    name: string;
    email: string;
    image:string;
    instagram:string;
    facebook:string;
    linkedin:string;
    bio:string;
}


export interface AuthenticatedRequest extends Request {
    user?:IUser|null;
}


export const isAuth=async(req:AuthenticatedRequest,res:Response,next:NextFunction):Promise<void>=>{
        try{
            const authHeader =req.headers.authorization;
            if(!authHeader || !authHeader.startsWith("Bearer ")){
                res.status(401).json({message:"Please - login not Authorized"});
                return;
            }
            const token=authHeader.split(" ")[1];
            const decodedValue=jwt.verify(token,process.env.JWT_SECRET_KEY as string) as JwtPayload;
            
            if(!decodedValue || !decodedValue.user){
                res.status(401).json({message:"Please - login to access this resource"});
                return;
            }

            req.user=decodedValue.user;
            next();
        }catch(error:any){
            res.status(500).json({message:"Please - login to access this resource"});
        }
}