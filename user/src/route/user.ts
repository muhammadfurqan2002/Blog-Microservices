import express from 'express';
import { getUser, getUserProfile, loginUser, updateProfilePicture, updateUser } from '../controller/user.js';
import { isAuth } from '../middleware/isAuth.js';
import uploadFile from '../middleware/multer.js';


const userRoute=express.Router();

userRoute.post("/login",loginUser);
userRoute.get("/me",isAuth,getUser);
userRoute.get("/user/:id",getUserProfile);
userRoute.post("/user/update",isAuth,updateUser);
userRoute.post("/user/update/pic",isAuth,uploadFile,updateProfilePicture);


export default userRoute;