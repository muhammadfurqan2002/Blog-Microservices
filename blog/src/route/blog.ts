import express from 'express';
import { deleteComment, getAllBlogs, getBlogById, getCommentsByBlogId, postComment, saveBlog, updateComment } from '../controller/blog.js';
import { isAuth } from '../middleware/isAuth.js';

const blogRouter=express.Router();

blogRouter.get('/blog/all',getAllBlogs);
blogRouter.get('/blog/:id',getBlogById);
blogRouter.post("/blog/:blogId/comments",isAuth,postComment);
blogRouter.get("/blog/:blogId/comments",getCommentsByBlogId);
blogRouter.post("/blog/comments/commentId",isAuth,updateComment);
blogRouter.delete("/blog/comments/commentId",isAuth,deleteComment);
blogRouter.post("/blog/:blogId/saved",isAuth,saveBlog);

export default blogRouter;

