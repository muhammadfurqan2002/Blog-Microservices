import mongoose from 'mongoose';

const connectDb=async()=>{
    mongoose.connect(process.env.MONGO_URL as string).then((msg)=>{
            console.log("Connected to MongoDB");
    }).catch((error)=>{
        console.error("Error connecting to MongoDB:", error);
    });
}

export default connectDb;