
import express from 'express'
import morgan from 'morgan'
import http from 'http'
import { createProxyMiddleware } from 'http-proxy-middleware'
import { refreshTTL } from './config/redis.js'

const app = express()
const server = http.createServer(app)

app.use(morgan('combined'))

const proxies = {}
const agentProxy = {}

// Preview proxy
function getProxy(sandboxId) {
    if (!proxies[sandboxId]) {
        proxies[sandboxId] = createProxyMiddleware({
            target: `http://sandbox-service-${sandboxId}:80`,
            changeOrigin: true
        })
    }

    return proxies[sandboxId]
}

// Agent proxy
function getAgentProxy(sandboxId) {
    if (!agentProxy[sandboxId]) {
        agentProxy[sandboxId] = createProxyMiddleware({
            target: `http://sandbox-service-${sandboxId}:3000`,
            changeOrigin: true
        })
    }

    return agentProxy[sandboxId]
}


// Health check
app.get('/api/status/healthz', (req, res) => {
    res.status(200).json({
        status: 'ok'
    })
})

app.get('/api/status/readyz', (req, res) => {
    res.status(200).json({
        status: 'ready'
    })
})

// Select proxy using hostname
function getSelectedProxy(host) {
    const hostname = (host || '').split(':')[0]

    const match = hostname.match(
        /^([a-f0-9-]+)\.(agent|preview)\.(?:localhost|codespace-studio\.bbroot\.com)$/
    )

    if (!match) {
        return null
    }

    const [, sandboxId, type] = match

    if (type === 'agent') {
        return getAgentProxy(sandboxId)
    }

    return getProxy(sandboxId)
}

// HTTP proxy
// HTTP proxy
app.use(async (req, res, next) => {
    const proxy = getSelectedProxy(req.headers.host)

    if (!proxy) {
        return res.status(404).json({
            message: 'Invalid sandbox hostname'
        })
    }

    const sandboxId = req.headers.host.split('.')[0]
    await refreshTTL(sandboxId).catch(console.error)

    proxy(req, res, next)
})

// WebSocket proxy
server.on('upgrade', (req, socket, head) => {
    const proxy = getSelectedProxy(req.headers.host)

    if (!proxy) {
        socket.destroy()
        return
    }

    proxy.upgrade(req, socket, head)
})

export default server
