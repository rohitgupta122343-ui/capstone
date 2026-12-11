
import express from 'express'
import morgan from 'morgan'
import { createProxyMiddleware } from 'http-proxy-middleware'

const app = express()
app.use(morgan("combined"))

const proxies = {}
const agentProxy = {}

function getProxy(sandboxId) {
    const target = `http://sandbox-service-${sandboxId}`

    if (!proxies[sandboxId]) {
        proxies[sandboxId] = createProxyMiddleware({
            target,
            changeOrigin: true,
            ws: true
        })
    }

    return proxies[sandboxId]
}

function getAgentProxy(sandboxId) {
    const target = `http://sandbox-service-${sandboxId}:3000`

    if (!agentProxy[sandboxId]) {
        agentProxy[sandboxId] = createProxyMiddleware({
            target,
            changeOrigin: true,
            ws: true
        })
    }

    return agentProxy[sandboxId]
}

app.get('/api/status/healthz', (req, res) => {
    res.status(200).json({ status: 'ok' })
})

app.get('/api/status/readyz', (req, res) => {
    res.status(200).json({ status: 'ready' })
})

app.use((req, res, next) => {
    const host = req.headers.host
    const sandboxId = host.split('.')[0]

    if (host.split('.')[1] === 'agent') {
        return getAgentProxy(sandboxId)(req, res, next)
    } else {
        return getProxy(sandboxId)(req, res, next)
    }
})

export default app