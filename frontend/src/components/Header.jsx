import {
  Box,
  Check,
  Code2,
  Copy,
  ExternalLink,
  Eye,
  FolderKanban,
  Terminal as TerminalIcon,
} from 'lucide-react'
import { useState } from 'react'

export default function Header({
  projectTitle,
  sandboxId,
  previewUrl,
  activeTab,
  onTabChange,
  isTerminalOpen,
  onToggleTerminal,
  terminalStatus,
  onNewSandbox,
}) {
  const [copied, setCopied] = useState(false)

  const handleCopyId = async () => {
    try {
      await navigator.clipboard.writeText(sandboxId)
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    } catch {
      // Clipboard API may fail in insecure contexts
    }
  }

  const statusColor =
    terminalStatus === 'connected'
      ? 'bg-emerald-400'
      : terminalStatus === 'connecting'
        ? 'bg-amber-400 animate-pulse'
        : 'bg-zinc-500'

  return (
    <header className="flex h-12 shrink-0 items-center justify-between border-b border-zinc-800/80 bg-[#0d0d10] px-3.5">
      {/* Left: Brand, Project Title & Sandbox ID */}
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-500/20 text-indigo-400 ring-1 ring-indigo-500/30">
            <Box className="h-4 w-4" />
          </div>
          <span className="hidden text-sm font-semibold tracking-tight text-zinc-100 sm:inline">
            {projectTitle || 'Sandbox Studio'}
          </span>
        </div>

        <span className="h-4 w-px bg-zinc-800" />

        <button
          type="button"
          onClick={handleCopyId}
          title={`Copy sandbox ID: ${sandboxId}`}
          className="inline-flex max-w-[200px] cursor-pointer items-center gap-1.5 rounded-md border border-zinc-800 bg-zinc-900/70 px-2.5 py-1 font-mono text-[11px] text-zinc-300 transition-colors hover:border-zinc-700 hover:text-zinc-100"
        >
          <span className="truncate">{sandboxId}</span>
          {copied ? (
            <Check className="h-3 w-3 shrink-0 text-emerald-400" />
          ) : (
            <Copy className="h-3 w-3 shrink-0 text-zinc-500" />
          )}
        </button>
      </div>

      {/* Center: Mode Switcher */}
      <div className="flex items-center rounded-lg border border-zinc-800 bg-zinc-950/70 p-0.5">
        <button
          type="button"
          onClick={() => onTabChange('preview')}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium transition-colors ${
            activeTab === 'preview'
              ? 'bg-zinc-800 text-zinc-100 shadow-sm'
              : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <Eye className="h-3.5 w-3.5" />
          Preview
        </button>
        <button
          type="button"
          onClick={() => onTabChange('code')}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium transition-colors ${
            activeTab === 'code'
              ? 'bg-zinc-800 text-zinc-100 shadow-sm'
              : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <Code2 className="h-3.5 w-3.5" />
          Code
        </button>
      </div>

      {/* Right: Actions */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onToggleTerminal}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
            isTerminalOpen
              ? 'border-zinc-700 bg-zinc-800/90 text-zinc-100'
              : 'border-zinc-800 bg-zinc-900/60 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
          }`}
          title="Toggle terminal panel"
        >
          <span className={`h-1.5 w-1.5 rounded-full ${statusColor}`} />
          <TerminalIcon className="h-3.5 w-3.5" />
          <span className="hidden md:inline">Terminal</span>
        </button>

        <a
          href={previewUrl}
          target="_blank"
          rel="noopener noreferrer"
          title="Open preview in new tab"
          className="inline-flex items-center gap-1.5 rounded-md border border-zinc-800 bg-zinc-900/60 px-2.5 py-1 text-xs font-medium text-zinc-300 transition-colors hover:border-zinc-700 hover:bg-zinc-800 hover:text-zinc-100"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          <span className="hidden md:inline">Open</span>
        </a>

        <button
          type="button"
          onClick={onNewSandbox}
          className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-indigo-500/30 bg-indigo-500/15 px-2.5 py-1 text-xs font-medium text-indigo-300 transition-colors hover:bg-indigo-500/25 hover:text-indigo-200"
          title="Back to projects"
        >
          <FolderKanban className="h-3.5 w-3.5" />
          <span className="hidden lg:inline">Projects</span>
        </button>
      </div>
    </header>
  )
}
