import express from 'express';
import { isAuth } from '../middleware/isAuth.js';
import uploadFile from '../middleware/multer.js';
import { createBlog, deleteBlog, updateBlog } from '../controller/blog.js';

const authRouter=express.Router();


authRouter.post('/blog/new',isAuth,uploadFile,createBlog);
authRouter.post('/blog/:id',isAuth,uploadFile,updateBlog);
authRouter.delete('/blog/:id',isAuth,deleteBlog);


export default authRouter;