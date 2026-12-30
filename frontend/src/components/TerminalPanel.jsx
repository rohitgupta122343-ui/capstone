import '@xterm/xterm/css/xterm.css'
import { FitAddon } from '@xterm/addon-fit'
import { Terminal } from '@xterm/xterm'
import {
  AlertCircle,
  ChevronDown,
  RotateCw,
  Settings2,
  Terminal as TerminalIcon,
  Trash2,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { io } from 'socket.io-client'
import { getAgentHost, getTerminalSocketPath, isLocal } from '../lib/api'

export default function TerminalPanel({ sandboxId, onClose, onStatusChange }) {
  const containerRef = useRef(null)
  const termRef = useRef(null)
  const fitAddonRef = useRef(null)
  const socketRef = useRef(null)

  const [status, setStatus] = useState('connecting') // 'connecting' | 'connected' | 'disconnected' | 'error'
  const [statusMessage, setStatusMessage] = useState('')
  const [reconnectToken, setReconnectToken] = useState(0)
  const [showSettings, setShowSettings] = useState(false)
  const [socketUrl, setSocketUrl] = useState(() => isLocal ? window.location.origin : `https://${getAgentHost(sandboxId)}`)
  const [useProxy, setUseProxy] = useState(isLocal)
  const [draftUrl, setDraftUrl] = useState(() => isLocal ? window.location.origin : `https://${getAgentHost(sandboxId)}`)

  const agentHost = getAgentHost(sandboxId)
  const socketPath = useProxy ? getTerminalSocketPath(sandboxId) : '/socket.io'

  useEffect(() => {
    onStatusChange?.(status)
  }, [status, onStatusChange])

  useEffect(() => {
    if (!containerRef.current || !sandboxId) return

    const term = new Terminal({
      cursorBlink: true,
      fontSize: 13,
      lineHeight: 1.35,
      fontFamily: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
      theme: {
        background: '#09090b',
        foreground: '#e4e4e7',
        cursor: '#818cf8',
        selectionBackground: 'rgba(99, 102, 241, 0.35)',
        black: '#18181b',
        red: '#f87171',
        green: '#4ade80',
        yellow: '#fbbf24',
        blue: '#60a5fa',
        magenta: '#c084fc',
        cyan: '#22d3ee',
        white: '#e4e4e7',
        brightBlack: '#52525b',
        brightRed: '#fca5a5',
        brightGreen: '#86efac',
        brightYellow: '#fde68a',
        brightBlue: '#93c5fd',
        brightMagenta: '#d8b4fe',
        brightCyan: '#67e8f9',
        brightWhite: '#fafafa',
      },
    })

    const fitAddon = new FitAddon()
    term.loadAddon(fitAddon)
    term.open(containerRef.current)

    const safeFit = () => {
      const el = containerRef.current
      if (!el || el.clientWidth === 0 || el.clientHeight === 0) return
      try {
        fitAddon.fit()
      } catch {
        // Ignore fit race when panel is collapsed
      }
    }

    requestAnimationFrame(safeFit)

    termRef.current = term
    fitAddonRef.current = fitAddon

    term.writeln(
      useProxy
        ? `\x1b[90mConnecting via proxy ${socketPath} → http://127.0.0.1 (Host: ${agentHost})...\x1b[0m`
        : `\x1b[90mConnecting directly to ${socketUrl} (Host: ${agentHost})...\x1b[0m`,
    )
    setStatus('connecting')
    setStatusMessage('')

    const socket = io(socketUrl, {
      path: socketPath,
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 5,
      reconnectionDelay: 1500,
      timeout: 10000,
    })

    socketRef.current = socket

    socket.on('connect', () => {
      setStatus('connected')
      setStatusMessage('')
      term.writeln(`\x1b[32mConnected to sandbox terminal.\x1b[0m\r\n`)
      safeFit()
    })

    socket.on('terminal-output', (data) => {
      if (data !== undefined && data !== null) {
        term.write(typeof data === 'string' ? data : String(data))
      }
    })

    socket.on('disconnect', (reason) => {
      setStatus('disconnected')
      setStatusMessage(reason || 'Disconnected')
      term.writeln(`\r\n\x1b[33m[Disconnected: ${reason}]\x1b[0m`)
    })

    socket.on('connect_error', (err) => {
      setStatus('error')
      const httpStatus =
        err?.context?.status || (typeof err?.description === 'number' ? err.description : null)
      const statusPrefix = httpStatus ? `HTTP ${httpStatus} — ` : ''
      const msg = `${statusPrefix}${err?.message || 'Connection failed'} (${socketPath})`
      setStatusMessage(msg)
      term.writeln(`\r\n\x1b[31m[Connection error: ${msg}]\x1b[0m`)
      if (useProxy) {
        term.writeln(
          `\x1b[90mEnsure sandbox is listening on http://127.0.0.1 and accepts Host: ${agentHost}.\x1b[0m`,
        )
      }
    })

    socket.io.on('reconnect_attempt', (attempt) => {
      setStatus('connecting')
      setStatusMessage(`Reconnecting (${attempt}/5)...`)
      term.writeln(`\x1b[90mReconnecting to ${socketPath} (attempt ${attempt}/5)...\x1b[0m`)
    })

    socket.io.on('reconnect_failed', () => {
      setStatus('error')
      const msg = `Terminal unavailable at ${socketPath} after 5 attempts`
      setStatusMessage(msg)
      term.writeln(`\r\n\x1b[31m[${msg}. Click Reconnect to try again.]\x1b[0m`)
    })

    const dataDisposable = term.onData((input) => {
      if (socket.connected) {
        socket.emit('terminal-input', input)
      }
    })

    const resizeObserver = new ResizeObserver(safeFit)
    resizeObserver.observe(containerRef.current)

    return () => {
      resizeObserver.disconnect()
      dataDisposable.dispose()
      socket.io.off('reconnect_attempt')
      socket.io.off('reconnect_failed')
      socket.removeAllListeners()
      socket.disconnect()
      term.dispose()
      socketRef.current = null
      termRef.current = null
      fitAddonRef.current = null
    }
  }, [sandboxId, socketUrl, socketPath, useProxy, agentHost, reconnectToken])

  const handleClear = () => {
    termRef.current?.clear()
  }

  const handleReconnect = () => {
    setReconnectToken((prev) => prev + 1)
  }

  const handleApplyUrl = (e) => {
    e.preventDefault()
    const next = draftUrl.trim()
    if (!next) return
    setUseProxy(next === window.location.origin)
    setSocketUrl(next)
    setShowSettings(false)
  }

  const badgeClass =
    status === 'connected'
      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
      : status === 'connecting'
        ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
        : 'bg-red-500/15 text-red-300 border-red-500/30'

  const dotClass =
    status === 'connected'
      ? 'bg-emerald-400'
      : status === 'connecting'
        ? 'bg-amber-400 animate-pulse'
        : 'bg-red-400'

  return (
    <div className="relative flex h-full min-h-0 w-full min-w-0 flex-col bg-[#09090b]">
      {/* Terminal Header */}
      <div className="flex min-h-11 shrink-0 items-center justify-between gap-2 border-b border-zinc-800/80 bg-[#0d0d10] px-3 md:h-9 md:min-h-0">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-200">
            <TerminalIcon className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
            Terminal
          </div>

          <span
            title={statusMessage || status}
            className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-medium capitalize ${badgeClass}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${dotClass}`} />
            {status}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => {
              setDraftUrl(socketUrl)
              setShowSettings((prev) => !prev)
            }}
            title="Socket.IO connection settings"
            className={`inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded transition-colors md:h-6 md:w-6 ${
              showSettings
                ? 'bg-zinc-800 text-zinc-100'
                : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'
            }`}
          >
            <Settings2 className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={handleReconnect}
            title="Reconnect terminal"
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-200 md:h-6 md:w-6"
          >
            <RotateCw className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={handleClear}
            title="Clear terminal"
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-200 md:h-6 md:w-6"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={onClose}
            title="Hide terminal"
            className="hidden h-6 w-6 cursor-pointer items-center justify-center rounded text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-200 md:inline-flex"
          >
            <ChevronDown className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Socket settings popover */}
      {showSettings && (
        <form
          onSubmit={handleApplyUrl}
          className="flex flex-wrap items-center gap-2 border-b border-zinc-800 bg-zinc-900/95 px-3 py-2 text-xs"
        >
          <span className="text-zinc-400">Socket URL:</span>
          <input
            type="text"
            value={draftUrl}
            onChange={(e) => setDraftUrl(e.target.value)}
            className="min-h-10 w-full min-w-0 flex-1 rounded border border-zinc-700 bg-zinc-950 px-2 py-1 font-mono text-[11px] text-zinc-200 focus:border-indigo-500 focus:outline-none sm:w-auto sm:min-w-[200px] md:min-h-0"
          />
          <button
            type="button"
            onClick={() => {
              setUseProxy(true)
              setDraftUrl(window.location.origin)
              setSocketUrl(window.location.origin)
              setShowSettings(false)
            }}
            className="min-h-10 cursor-pointer rounded border border-zinc-700 bg-zinc-800 px-3 py-1 text-[11px] text-zinc-300 hover:bg-zinc-700 md:min-h-0 md:px-2"
          >
            Use Vite Proxy
          </button>
          <button
            type="button"
            onClick={() => {
              setUseProxy(false)
              setDraftUrl(`http://${agentHost}`)
              setSocketUrl(`http://${agentHost}`)
              setShowSettings(false)
            }}
            className="min-h-10 cursor-pointer rounded border border-zinc-700 bg-zinc-800 px-3 py-1 text-[11px] text-zinc-300 hover:bg-zinc-700 md:min-h-0 md:px-2"
          >
            Use Agent Host
          </button>
          <button
            type="submit"
            className="min-h-10 cursor-pointer rounded bg-indigo-500 px-3 py-1 text-[11px] font-medium text-white hover:bg-indigo-400 md:min-h-0 md:px-2.5"
          >
            Reconnect
          </button>
        </form>
      )}

      {/* Disconnected / error banner with quick Reconnect */}
      {(status === 'error' || status === 'disconnected') && (
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-red-500/30 bg-red-500/10 px-3 py-1.5 text-[11px] text-red-200">
          <div className="flex min-w-0 items-center gap-1.5">
            <AlertCircle className="h-3.5 w-3.5 shrink-0 text-red-400" />
            <span className="truncate">{statusMessage || 'Terminal not connected'}</span>
          </div>
          <button
            type="button"
            onClick={handleReconnect}
            className="inline-flex min-h-10 shrink-0 cursor-pointer items-center gap-1 rounded border border-red-500/40 bg-red-500/20 px-3 py-0.5 text-[11px] font-medium text-red-100 transition-colors hover:bg-red-500/30 md:min-h-0 md:px-2"
          >
            <RotateCw className="h-3 w-3" />
            Reconnect
          </button>
        </div>
      )}

      {/* xterm.js container */}
      <div
        ref={containerRef}
        className="min-h-0 w-full max-w-full flex-1 overflow-hidden bg-[#09090b]"
      />
    </div>
  )
}
