import axios from "axios";
import { sql } from "../utils/db.js";
import dotenv from "dotenv";
dotenv.config();
import TryCatch from "../utils/TryCatch.js";
import { redisClient } from "../utils/redis.js";
import { Request, Response } from "express";
import { AuthenticatedRequest } from "../middleware/isAuth.js";

const USER_SERVICE_URL = process.env.USER_SERVICE_URL;

export const getAllBlogs = TryCatch(async (req, res) => {
  let blogs;
  const { searchQuery = "", category = "" } = req.query;

  const cacheKey = `blogs:${searchQuery}:${category}`;
  const cacheData = await redisClient.get(cacheKey);

  if (cacheData) {
    return res.status(200).json({ blogs: JSON.parse(cacheData) });
  }

  if (searchQuery && category) {
    blogs = await sql`SELECT * FROM blogs WHERE (title ILIKE ${
      "%" + searchQuery + "%"
    } OR description ILIKE ${
      "%" + searchQuery + "%"
    }) AND category=${category} ORDER BY create_at DESC`;
  } else if (searchQuery) {
    blogs = await sql`SELECT * FROM blogs WHERE (title ILIKE ${
      "%" + searchQuery + "%"
    } OR description ILIKE ${"%" + searchQuery + "%"}) ORDER BY create_at DESC`;
  } else if (category) {
    blogs =
      await sql`SELECT * FROM blogs WHERE category=${category} ORDER BY create_at DESC`;
  } else {
    blogs = await sql`SELECT * FROM blogs ORDER BY create_at DESC`;
  }

  await redisClient.set(cacheKey, JSON.stringify(blogs), { EX: 300 });

  res.status(200).json({
    success: true,
    blogs,
  });
});

export const getBlogById = TryCatch(async (req, res) => {
  let { id } = req.params;

  const cacheKey = `blog:${id}`;
  const cacheData = await redisClient.get(cacheKey);
  if (cacheData) {
    return res.status(200).json(JSON.parse(cacheData));
  }
  let blog = await sql`SELECT * FROM blogs WHERE id=${id}`;

  if (!blog[0].length) {
    return res.status(404).json({ message: "Blog not found" });
  }

  const { data } = await axios.get(
    `${USER_SERVICE_URL}/api/v1/user/${blog[0].author}`
  );

  await redisClient.set(
    cacheKey,
    JSON.stringify({
      blog: blog[0],
      author: data,
    }),
    { EX: 300 }
  );

  res.status(200).json({
    blog: blog[0],
    author: data,
  });
});

export const postComment = TryCatch(
  async (req: AuthenticatedRequest, res: Response) => {
    const { blogId } = req.params;
    const userId = req.user?._id;
    const username = req.user?.name;
    const { comment } = req.body;

    if (!userId) {
      return res.status(401).json({ message: "Please login to post comment" });
    }

    const result =
      await sql`INSERT INTO comments (blogid,userid,username,comment) VALUES (${blogId},${userId},${username},${comment}) RETURNING *`;

    res
      .status(201)
      .json({ message: "Comment posted successfully", comment: result[0] });
  }
);

export const getCommentsByBlogId = TryCatch(async (req, res) => {
  const { blogId } = req.params;
  const comments =
    await sql`SELECT * FROM comments WHERE blogid=${blogId} ORDER BY create_at DESC`;

  res.status(200).json(comments);
});

export const deleteComment = TryCatch(
  async (req: AuthenticatedRequest, res: Response) => {
    const { commentId } = req.params;
    const userId = req.user?._id;
    const comment = await sql`SELECT * FROM comments WHERE id=${commentId}`;

    if (comment[0].blogid !== userId) {
      return res
        .status(403)
        .json({ message: "You are not authorized to delete this comment" });
    }

    if (comment.length===0) {
      return res.status(404).json({ message: "Comment not found" });
    }

    await sql`DELETE FROM comments WHERE id=${commentId}`;
    res.status(200).json({ message: "Comment deleted successfully" });
  }
);

export const updateComment = TryCatch(
  async (req: AuthenticatedRequest, res: Response) => {
    const { commentId } = req.params;
    const { msg } = req.body;

    const comment = await sql`SELECT * FROM comments WHERE id=${commentId}`;
    if (comment.length===0) {
      return res.status(404).json({ message: "Comment not found" });
    }

    if (comment[0]?.authorid !== req.user?._id) {
      return res
        .status(403)
        .json({ message: "You can only update your own comment" });
    }

    const updatedComment = await sql`
    UPDATE comments
    SET msg = ${msg}, updated_at = NOW()
    WHERE id = ${commentId}
    RETURNING *
  `;

    return res.status(200).json({
      message: "Comment updated successfully",
      comment: updatedComment,
    });
  }
);

export const saveBlog = TryCatch(
  async (req: AuthenticatedRequest, res: Response) => {
    const { blogId } = req.params;
    const userId = req.user?._id;
    if (!userId) {
      return res.status(403).json({ message: "Not Authorized" });
    }
    const blog = await sql`SELECT * FROM blogs WHERE id=${blogId}`;

    if (blog.length===0) {
      return res.status(404).json({ message: "Blog not found" });
    }

    const existBlog =
      await sql`SELECT * FROM savedblogs WHERE userid=${userId} AND blogid=${blogId}`;

    if (existBlog.length===0) {
      return res.status(400).json({ message: "Blog already saved" });
    }

    const insertResult = await sql`
    INSERT INTO savedblogs (userid, blogid)
    VALUES (${userId}, ${blogId})
    RETURNING *
  `;

    return res.status(201).json({
      message: "Blog saved successfully",
      savedBlog: insertResult[0],
    });
  }
);
