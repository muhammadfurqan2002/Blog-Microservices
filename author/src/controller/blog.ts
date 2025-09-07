import { Response } from "express";
import { AuthenticatedRequest } from "../middleware/isAuth.js";
import TryCatch from "../utils/TryCatch.js";
import getBuffer from "../utils/dataUri.js";
import { sql } from "../utils/db.js";
import {v2 as cloudinary} from 'cloudinary'
import { invalidateCacheJob } from "../utils/rabbitmq.js";




export const createBlog=TryCatch(async(req:AuthenticatedRequest,res:Response)=>{
    const {title,description,blogcontent,category,}=req.body;
    const file=req.file;

    if(!file){
        return res.status(400).json({message:'Image is required'});
    }
    if(!title || !description || !blogcontent || !category){
        return res.status(400).json({message:'All fields are required'});
    }
    const buffer=getBuffer(file);
    if(!buffer || !buffer.content){
        return res.status(400).json({message:'Invalid image file'});
    }

    const cloud=await   cloudinary.uploader.upload(buffer.content,{
        folder:'blogs'
    })
    
    const result=await sql`
    INSERT INTO blogs(title,description,blogcontent,image,category,author) 
    VALUES(${title},${description},${blogcontent},${cloud.secure_url},${category},${req.user?._id})
    RETURNING *
    `
    await invalidateCacheJob(["blogs:*"]);
    res.status(201).json({message:'Blog created successfully',blog:result[0]});
})




export const updateBlog=TryCatch(async(req:AuthenticatedRequest,res:Response)=>{
    const { id } = req.params;
    const {title,description,blogcontent,category,}=req.body;
    const file=req.file;

    const blog=await sql`SELECT * FROM blogs WHERE id=${id}`;

    if(!blog.length){
        return res.status(404).json({message:'Blog not found'});
    }

    if(blog[0].author !== req.user?._id){
        return res.status(403).json({message:'You are not authorized to update this blog'});
    }

    let imageUrl=blog[0].image;

    if(file){
        const buffer=getBuffer(file);
        if(!buffer || !buffer.content){
            return res.status(400).json({message:'Invalid image file'});
        }
        const cloud=await cloudinary.uploader.upload(buffer.content,{
            folder:'blogs'
        });
        imageUrl=cloud.secure_url;
    }
    const updatedBlog=await sql`
        UPDATE blogs 
        SET title=${title || blog[0].title},
        description=${description || blog[0].description},
        blogcontent=${blogcontent || blog[0].blogcontent},
        image=${imageUrl},
        category=${category || blog[0].category}
        WHERE id=${id}
        RETURNING *
    `;

    await invalidateCacheJob(["blogs:*",`blogs:${id}`]);
    res.status(200).json({message:'Blog updated successfully',blog:updatedBlog[0]});
})



export const deleteBlog=TryCatch(async(req:AuthenticatedRequest,res:Response)=>{
    const { id } = req.params;

    const blog=await sql`SELECT * FROM blogs WHERE id=${id}`;
    if(!blog.length){
        return res.status(404).json({message:'Blog not found'});
    }
    if(blog[0].author !== req.user?._id){
        return res.status(403).json({message:'You are not authorized to delete this blog'});
    }
    await sql`DELETE FROM savedblogs WHERE blogid=${id}`;
    await sql`DELETE FROM comments WHERE blogid=${id}`;
    await sql`DELETE FROM blogs WHERE id=${id}`;

    await invalidateCacheJob(["blogs:*",`blogs:${req.params.id}`]);
    res.status(200).json({message:'Blog deleted successfully'});
})

