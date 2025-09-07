import { Request, Response } from "express";
import User from "../model/user.js";
import jwt from "jsonwebtoken";
import { AuthenticatedRequest } from "../middleware/isAuth.js";
import TryCatch from "../utils/TryCatch.js";
import getBuffer from "../utils/dataUri.js";
import {v2 as cloudinary} from "cloudinary";

export const loginUser=TryCatch(async(req:Request,res:Response)=>{

    const { email, image, name } = req.body;
    let user = await User.findOne({ email });

    if (!user) {
      user = await User.create({ email, image, name });
    }

    const token = jwt.sign({ user }, process.env.JWT_SECRET_KEY as string, {
      expiresIn: "1d",
    });

    res.status(200).json({
      message: "User logged in successfully",
      user,
      token,
    });

});



export const getUser=TryCatch(async(req:AuthenticatedRequest,res:Response)=>{

  res.json(req.user);
});


export const getUserProfile=TryCatch(async(req:Request,res:Response)=>{

  const userId=req.params.id;
  const user=await User.findById(userId);
  
  if(!user){
    res.status(404).json({message:"User not found"});
    return;
  }

  res.status(200).json(user);
})


export const updateUser=TryCatch(async(req:AuthenticatedRequest,res:Response)=>{

  const userId=req.user?._id;
  const { name ,bio,linkedin,instagram,facebook} = req.body;

  const user=await User.findByIdAndUpdate(userId,{ instagram,name ,linkedin,facebook,bio},{ new: true });

  if(!user){
    res.status(404).json({message:"User not found"});
    return;
  }

  const token=jwt.sign({user},process.env.JWT_SECRET_KEY as string,{ expiresIn:"1d" });

  res.status(200).json({message:"User Updated",user,token});
});



export const updateProfilePicture=TryCatch(async(req:AuthenticatedRequest,res:Response)=>{
  const file=req.file;
  if(!file){
    res.status(400).json({message:"Please provide a file"});
    return;
  }
  const fileBuffer=getBuffer(file);
  if(!fileBuffer || !fileBuffer.content){
    res.status(400).json({message:"Invalid file"});
    return;
  }

  const cloud=await cloudinary.uploader.upload(fileBuffer.content,{
    folder:"blogs",
  });
  const user=await User.findByIdAndUpdate(req.user?._id,{ image:cloud.secure_url },{ new:true });

  if(!user){
    res.status(404).json({message:"User not found"});
    return;
  }

  const token=jwt.sign({user},process.env.JWT_SECRET_KEY as string,{ expiresIn:"1d" });

  res.status(200).json({message:"Profile Picture Updated",user,token});


});

