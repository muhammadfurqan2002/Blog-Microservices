import express from 'express';
import dotenv from 'dotenv';
import { sql } from './utils/db.js';
dotenv.config();
import blogRouter from './route/blog.js';
import { v2 as cloudinary } from 'cloudinary';
import { connectRabbitMQ } from './utils/rabbitmq.js';


const app=express();

connectRabbitMQ();

cloudinary.config({
    cloud_name:process.env.CLOUD_NAME,
    api_key:process.env.CLOUD_API_KEY,
    api_secret:process.env.CLOUD_SECRET_KEY,
});



const port=process.env.PORT || 5001;
async function initDB(){
    try{
        await sql`
        CREATE TABLE IF NOT EXISTS blogs(
            id SERIAL PRIMARY KEY,
            title VARCHAR(255) NOT NULL,
            description VARCHAR(255) NOT NULL,
            blogcontent TEXT NOT NULL,
            image VARCHAR(255) NOT NULL,
            category VARCHAR(100) NOT NULL,
            author VARCHAR(100) NOT NULL,   
            create_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
        `
        await sql`
        CREATE TABLE IF NOT EXISTS comments(
            id SERIAL PRIMARY KEY,
            comment VARCHAR(255) NOT NULL,
            userid VARCHAR(255) NOT NULL,
            username VARCHAR(255) NOT NULL,
            blogid VARCHAR(100) NOT NULL,
            create_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
        `
        await sql`
        CREATE TABLE IF NOT EXISTS savedblogs(
            id SERIAL PRIMARY KEY,
            userid VARCHAR(255) NOT NULL,
            blogid VARCHAR(100) NOT NULL,
            create_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
        `
        console.log('DB connected successfully');
    }catch(err){
        console.log('DB connection error',err);
    }
}



app.use(express.json());
app.use('/api/v1',blogRouter);


initDB().then(()=>{

app.listen(port,()=>{
    console.log(`Author service is running on port ${port}`);
});
}).catch(()=>{
    console.log('Error in DB initialization');
})
