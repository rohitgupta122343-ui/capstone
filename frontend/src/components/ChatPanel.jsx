import {
  AlertCircle,
  CheckCircle2,
  FileCode2,
  FileEdit,
  FolderSearch,
  Loader2,
  PanelLeftClose,
  Send,
  Sparkles,
  Square,
  User,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

const STARTER_PROMPTS = [
  'Make the theme dark red with sleek modern cards',
  'Create a responsive SaaS landing page with hero and pricing',
  'Build a clean todo dashboard with filters and stats',
]

function formatTime(ts) {
  if (!ts) return ''
  return new Date(ts).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  })
}

function getEventIcon(text = '') {
  const lower = text.toLowerCase()
  if (lower.includes('error') || lower.includes('failed')) {
    return <AlertCircle className="h-3.5 w-3.5 shrink-0 text-red-400" />
  }
  if (lower.includes('updated successfully') || lower.includes('read successfully')) {
    return <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
  }
  if (lower.includes('updating file')) {
    return <FileEdit className="h-3.5 w-3.5 shrink-0 text-indigo-400" />
  }
  if (lower.includes('reading file')) {
    return <FileCode2 className="h-3.5 w-3.5 shrink-0 text-sky-400" />
  }
  if (lower.includes('listed') || lower.includes('listing')) {
    return <FolderSearch className="h-3.5 w-3.5 shrink-0 text-amber-400" />
  }
  return <Sparkles className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
}

export default function ChatPanel({ messages, isStreaming, onSend, onStop, onCollapse }) {
  const [input, setInput] = useState('')
  const bottomRef = useRef(null)
  const textareaRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isStreaming])

  const handleSubmit = (e) => {
    e?.preventDefault()
    const trimmed = input.trim()
    if (!trimmed || isStreaming) return
    onSend(trimmed)
    setInput('')
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
    }
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit()
    }
  }

  const handleTextareaChange = (e) => {
    setInput(e.target.value)
    e.target.style.height = 'auto'
    e.target.style.height = `${Math.min(e.target.scrollHeight, 140)}px`
  }

  return (
    <section className="flex h-full min-h-0 w-full min-w-0 flex-col bg-[#0c0c0f]">
      {/* Chat header */}
      <div className="flex h-10 shrink-0 items-center justify-between border-b border-zinc-800/80 px-3.5">
        <div className="flex items-center gap-2 text-xs font-medium text-zinc-200">
          <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
          AI Agent
        </div>
        <div className="flex items-center gap-2">
          {isStreaming && (
            <span className="inline-flex items-center gap-1.5 text-[11px] text-indigo-300">
              <Loader2 className="h-3 w-3 animate-spin" />
              Generating...
            </span>
          )}
          {onCollapse && (
            <button
              type="button"
              onClick={onCollapse}
              title="Collapse AI chat"
              aria-label="Collapse AI chat"
              className="hidden h-7 w-7 cursor-pointer items-center justify-center rounded-md text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-100 md:inline-flex xl:hidden"
            >
              <PanelLeftClose className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Messages area */}
      <div className="flex-1 space-y-4 overflow-y-auto px-3.5 py-4">
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center px-2 text-center">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-400 ring-1 ring-indigo-500/25">
              <Sparkles className="h-5 w-5" />
            </div>
            <h2 className="text-sm font-medium text-zinc-200">What would you like to build?</h2>
            <p className="mt-1 max-w-[260px] text-xs leading-relaxed text-zinc-500">
              Describe your UI changes and the AI agent will inspect and update the sandbox files in
              real time.
            </p>

            <div className="mt-5 flex w-full flex-col gap-2">
              {STARTER_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => onSend(prompt)}
                  className="min-h-10 cursor-pointer rounded-lg border border-zinc-800/90 bg-zinc-900/50 px-3 py-2.5 text-left text-xs text-zinc-300 transition-colors hover:border-indigo-500/40 hover:bg-zinc-900 hover:text-zinc-100 md:min-h-0 md:py-2"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => {
            if (msg.role === 'user') {
              return (
                <div key={msg.id} className="flex justify-end gap-2.5">
                  <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-indigo-500/90 px-3.5 py-2.5 text-xs leading-relaxed text-white shadow-sm">
                    <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                  </div>
                  <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-zinc-800 text-zinc-300">
                    <User className="h-3.5 w-3.5" />
                  </div>
                </div>
              )
            }

            return (
              <div key={msg.id} className="flex gap-2.5">
                <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-500/20 text-indigo-400 ring-1 ring-indigo-500/30">
                  <Sparkles className="h-3.5 w-3.5" />
                </div>

                <div className="min-w-0 flex-1 space-y-2">
                  {/* SSE Event log */}
                  {msg.events && msg.events.length > 0 && (
                    <div className="overflow-hidden rounded-xl border border-zinc-800/90 bg-zinc-900/50">
                      <div className="divide-y divide-zinc-800/60">
                        {msg.events.map((ev, idx) => (
                          <div
                            key={`${msg.id}-ev-${idx}`}
                            className="flex items-start gap-2 px-3 py-2 text-[11px] leading-relaxed"
                          >
                            <span className="mt-0.5">{getEventIcon(ev.text)}</span>
                            <span className="min-w-0 flex-1 break-words font-mono text-zinc-300">
                              {ev.text}
                            </span>
                            <span className="shrink-0 font-mono text-[10px] text-zinc-600">
                              {formatTime(ev.timestamp)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {msg.isStreaming && (!msg.events || msg.events.length === 0) && (
                    <div className="inline-flex items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-900/50 px-3 py-2 text-xs text-zinc-400">
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-400" />
                      Connecting to agent stream...
                    </div>
                  )}

                  {msg.error && (
                    <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                      <span className="font-medium text-red-200">Error: </span>
                      {msg.error}
                    </div>
                  )}

                  {!msg.isStreaming && !msg.error && msg.events && msg.events.length === 0 && (
                    <div className="rounded-lg border border-zinc-800 bg-zinc-900/40 px-3 py-2 text-xs text-zinc-400">
                      Agent finished with no output.
                    </div>
                  )}
                </div>
              </div>
            )
          })
        )}
        <div ref={bottomRef} />
      </div>

      {/* Composer */}
      <form onSubmit={handleSubmit} className="shrink-0 border-t border-zinc-800/80 p-3">
        <div className="flex flex-col rounded-xl border border-zinc-800 bg-zinc-900/70 transition-colors focus-within:border-indigo-500/50 focus-within:bg-zinc-900">
          <textarea
            ref={textareaRef}
            rows={2}
            value={input}
            onChange={handleTextareaChange}
            onKeyDown={handleKeyDown}
            placeholder="Ask AI to edit your frontend..."
            className="w-full resize-none bg-transparent px-3.5 pt-3 pb-2 text-xs leading-relaxed text-zinc-100 placeholder-zinc-500 focus:outline-none"
          />

          <div className="flex items-center justify-between px-2.5 pb-2">
            <span className="text-[10px] text-zinc-500">Enter to send · Shift+Enter newline</span>

            {isStreaming ? (
              <button
                type="button"
                onClick={onStop}
                className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg bg-red-500/20 px-3.5 py-1.5 text-xs font-medium text-red-300 transition-colors hover:bg-red-500/30 md:min-h-0 md:px-2.5"
              >
                <Square className="h-3 w-3 fill-current" />
                Stop
              </button>
            ) : (
              <button
                type="submit"
                disabled={!input.trim()}
                className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg bg-indigo-500 px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-40 md:min-h-0 md:px-2.5"
              >
                <Send className="h-3 w-3" />
                Send
              </button>
            )}
          </div>
        </div>
      </form>
    </section>
  )
}
