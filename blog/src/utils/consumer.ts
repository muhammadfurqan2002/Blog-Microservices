import amqp from "amqplib";
import { redisClient } from "./redis.js";
import { sql } from "./db.js";

let channel:amqp.Channel;


interface CacheInvalidationMessage {
  action: string;
  key: string[];
}

export const startCacheConsumer = async () => {
  
  try{    

    const connection = await amqp.connect({
        protocol: "amqp",
        hostname: "localhost",
        port: 5672,
        username: "admin",
        password: "admin123",
    });

    channel=await connection.createChannel();

    const queueName="cache-invalidation";

    await channel.assertQueue(queueName,{durable:true});

    console.log("Cache Consumer connected to RabbitMQ");

    channel.consume(queueName,async(msg)=>{
        if(msg){
            try{
                const content=JSON.parse(msg.content.toString()) as CacheInvalidationMessage;

                console.log("Received cache invalidation message:",content);
       
                if(content.action==="invalidateCache"){
                    for(const pattern of content.key){
                        const key=await redisClient.keys(pattern);
                        if(key.length>0){
                          await redisClient.del(key);
                          console.log("Blog service cache invalidated for pattern:",pattern);

                          const searchQuery="";
                          const category="";

                          const cacheKey=`blogs:${searchQuery}:${category}`;
                          const blogs=await sql`SELECT * FROM blogs ORDER BY create_at DESC`;
                          await redisClient.set(cacheKey,JSON.stringify(blogs),{EX:300});

                          console.log("Cache repopulated for key:",cacheKey);
                        }
                    }
                }
                channel.ack(msg);
            }catch(error){
                console.error("Error processing cache invalidation message:",error);
                channel.nack(msg,false,true);
            }
        }
    })
  
}catch(error){
    console.error("Failed to connect to RabbitMQ",error);
  }
};
