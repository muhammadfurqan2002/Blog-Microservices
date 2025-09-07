import dotenv from "dotenv";
dotenv.config();
import express from "express";
import connectDb from "./utils/db.js";
import userRoutes from "./route/user.js";
import {v2 as cloudinary} from 'cloudinary';
import cors from "cors";

const app=express();
const port=process.env.PORT || 5000;


app.use(cors());

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

cloudinary.config({
    cloud_name:process.env.CLOUD_NAME,
    api_key:process.env.CLOUD_API_KEY,
    api_secret:process.env.CLOUD_SECRET_KEY,
});

connectDb();

app.use("/api/v1", userRoutes);

app.listen(port, () => {
    console.log(`User service listening on port ${port}`);
});