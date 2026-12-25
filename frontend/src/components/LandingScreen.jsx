import { ArrowRight, Code2, Loader2, Play, Sparkles, Terminal } from 'lucide-react'

export default function LandingScreen({ onStart, isStarting, error }) {
  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-[#09090b] bg-grid-pattern px-6">
      {/* Subtle radial glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 left-1/2 h-[520px] w-[780px] -translate-x-1/2 rounded-full bg-indigo-600/15 blur-[120px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 right-1/4 h-[300px] w-[420px] rounded-full bg-violet-600/10 blur-[100px]"
      />

      <div className="relative z-10 flex w-full max-w-2xl flex-col items-center text-center">
        {/* Badge */}
        <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900/80 px-3.5 py-1.5 text-xs font-medium text-zinc-300 shadow-sm backdrop-blur">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
          Isolated Cloud Sandbox Environment
        </div>

        {/* Title */}
        <h1 className="text-4xl font-semibold tracking-tight text-zinc-50 sm:text-5xl">
          Build frontends with AI in a{' '}
          <span className="bg-gradient-to-r from-indigo-400 via-violet-400 to-sky-400 bg-clip-text text-transparent">
            live sandbox
          </span>
        </h1>

        <p className="mt-4 max-w-xl text-sm leading-relaxed text-zinc-400 sm:text-base">
          Spin up an isolated React + Vite workspace in seconds. Chat with the AI agent to generate
          and edit UI, inspect or tweak files directly, run commands in the integrated terminal, and
          preview changes live.
        </p>

        {/* Primary CTA */}
        <div className="mt-9 flex flex-col items-center gap-3">
          <button
            type="button"
            onClick={onStart}
            disabled={isStarting}
            className="group inline-flex cursor-pointer items-center gap-2.5 rounded-xl bg-indigo-500 px-7 py-3.5 text-sm font-semibold text-white shadow-[0_0_0_1px_rgba(129,140,248,0.4),0_12px_32px_-8px_rgba(99,102,241,0.65)] transition-all hover:bg-indigo-400 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isStarting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Provisioning Sandbox...
              </>
            ) : (
              <>
                <Play className="h-4 w-4 fill-current" />
                Start Sandbox
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </>
            )}
          </button>

          {isStarting && (
            <p className="text-xs text-zinc-500">
              Calling <code className="text-zinc-400">POST /api/sandbox/start</code> and preparing
              preview server...
            </p>
          )}
        </div>

        {/* Error banner */}
        {error && (
          <div className="mt-5 w-full max-w-lg rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-left text-xs text-red-300">
            <p className="font-medium text-red-200">Unable to create sandbox</p>
            <p className="mt-1 break-words text-red-300/90">{error}</p>
          </div>
        )}

        {/* Feature cards */}
        <div className="mt-14 grid w-full grid-cols-1 gap-3 text-left sm:grid-cols-3">
          <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-4 backdrop-blur-sm">
            <div className="mb-2.5 inline-flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-400">
              <Sparkles className="h-4 w-4" />
            </div>
            <h3 className="text-sm font-medium text-zinc-100">AI Agent Chat</h3>
            <p className="mt-1 text-xs leading-relaxed text-zinc-500">
              Real-time SSE streaming as the agent reads, plans, and updates your project files.
            </p>
          </div>

          <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-4 backdrop-blur-sm">
            <div className="mb-2.5 inline-flex h-8 w-8 items-center justify-center rounded-lg bg-sky-500/15 text-sky-400">
              <Code2 className="h-4 w-4" />
            </div>
            <h3 className="text-sm font-medium text-zinc-100">Files & Live Preview</h3>
            <p className="mt-1 text-xs leading-relaxed text-zinc-500">
              Browse and patch source files directly alongside a responsive live preview iframe.
            </p>
          </div>

          <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-4 backdrop-blur-sm">
            <div className="mb-2.5 inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400">
              <Terminal className="h-4 w-4" />
            </div>
            <h3 className="text-sm font-medium text-zinc-100">Interactive Terminal</h3>
            <p className="mt-1 text-xs leading-relaxed text-zinc-500">
              Full xterm.js shell connected over Socket.IO for running npm scripts and commands.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
