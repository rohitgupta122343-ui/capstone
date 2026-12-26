
import mongoose from 'mongoose'

export async function connectToDb() {
    
    try{

        await mongoose.connect(process.env.AUTH_MONGO_URI)
        console.log('connected To Db')

    }catch(err){
        console.log('failed mongo connection',err)
    }
}