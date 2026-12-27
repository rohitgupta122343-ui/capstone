

import Redis from 'ioredis'

const redis = new Redis(process.env.REDIS_URL)
const subscriber = new Redis(process.env.REDIS_URL)

redis.on('connect',()=>{
    console.log('connected to redis successfully')
})

redis.on('error',()=>{
    console.log('redis connection error')
})

export async function refreshTTL(sandboxId){
    await redis.expire(`sandbox:${sandboxId}`,60 *20)
}