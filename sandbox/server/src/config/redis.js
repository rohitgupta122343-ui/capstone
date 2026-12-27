import Redis from 'ioredis'
import { deleteService } from '../kubernetes/service.js'
import { deletePod } from '../kubernetes/pods.js'

const redis = new Redis(process.env.REDIS_URL)
const subscriber = new Redis(process.env.REDIS_URL)

export async function createSandboxKey(sandboxId) {
    await redis.set(`sandbox:${sandboxId}`, JSON.stringify({ status: 'active' }), 'EX', 60 * 20)
}

subscriber.config('SET', 'notify-keyspace-events', 'Ex')
subscriber.subscribe('__keyevent@0__:expired')

subscriber.on('message', async (channel, key) => {
    const sandboxId = key.split(':')[1]
    console.log('Exprire, sandboxId:', sandboxId)

    await deletePod(sandboxId).catch(err => console.log(err.message))
    await deleteService(sandboxId).catch(err => console.log(err.message))
})

export default subscriber