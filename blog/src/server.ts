import express from 'express';
import dotenv from 'dotenv';
dotenv.config();

import blogRoutes from './route/blog.js';
import { redisClient } from './utils/redis.js';
import { startCacheConsumer } from './utils/consumer.js';
const app=express();
const port=process.env.PORT;

startCacheConsumer();

redisClient.connect().then(()=>{
    console.log('Connected to Redis');
}).catch((err)=>{
    console.error('Could not connect to Redis',err);
});

app.use('/api/v1',blogRoutes);


app.listen(port,()=>{
 console.log(`Blog service running on port ${port}`);   
})