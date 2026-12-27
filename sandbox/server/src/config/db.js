
import mongoose from "mongoose";

export const connectDB = async ()=>{

    try {
        await mongoose.connect(process.env.MONGO_URI)
        console.log('connected to Db ')
    } catch (error) {
        console.error('mongodb connection failed',error)
        process.exit(1)
    }
}