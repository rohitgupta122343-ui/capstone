import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const DOMAIN = '13.211.115.16.sslip.io'
const TARGET = `http://${DOMAIN}`

// /agent/<id>/... aur /socket-proxy/<id>/... ko sandbox tak bhejta hai
function sandboxProxy(prefix, ws = false) {
  const pattern = new RegExp(`^/${prefix}/([^/?]+)`)
  return {
    target: TARGET,
    ws,
    changeOrigin: false,
    rewrite: (path) => path.replace(pattern, ''),
    configure(proxy) {
      const setHost = (proxyReq, req) => {
        // originalUrl mein rewrite se pehle wala path hota hai
        const id = (req.originalUrl || req.url).match(pattern)?.[1] || req._sandboxId
        if (id) proxyReq.setHeader('Host', `${id}.agent.${DOMAIN}`)
      }
      proxy.on('proxyReq', setHost)
      proxy.on('proxyReqWs', setHost)
      proxy.on('error', (err) => console.error(`[${prefix}]`, err.message))
    },
  }
}

// WebSocket ke liye rewrite se pehle sandbox ID save karta hai
const saveSandboxId = {
  name: 'save-sandbox-id',
  configureServer(server) {
    server.httpServer?.on('upgrade', (req) => {
      req._sandboxId = req.url.match(/^\/socket-proxy\/([^/?]+)/)?.[1]
    })
  },
}

export default defineConfig({
  plugins: [react(), tailwindcss(), saveSandboxId],
  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': {
        target: TARGET,
        changeOrigin: true, // Host: 127.0.0.1, jaise curl mein
        configure(proxy) {
          proxy.on('proxyRes', (res, req) => console.log('[API]', res.statusCode, req.url))
          proxy.on('error', (err) => console.error('[API]', err.message))
        },
      },
      '/agent': sandboxProxy('agent'),
      '/socket-proxy': sandboxProxy('socket-proxy', true),
    },
  },
})