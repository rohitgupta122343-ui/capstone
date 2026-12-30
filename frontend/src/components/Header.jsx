import {
  Box,
  Check,
  Code2,
  Copy,
  ExternalLink,
  Eye,
  FolderKanban,
  PanelLeftClose,
  PanelLeftOpen,
  Terminal as TerminalIcon,
} from 'lucide-react'
import { useState } from 'react'

export default function Header({
  projectTitle,
  sandboxId,
  previewUrl,
  activeTab,
  onTabChange,
  isChatOpen,
  onToggleChat,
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
    <header className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-zinc-800/80 bg-[#0d0d10] px-2.5 md:h-12 md:px-3.5">
      {/* Left: Brand, Project Title & Tablet Chat Toggle */}
      <div className="flex min-w-0 items-center gap-2.5 md:gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-500/20 text-indigo-400 ring-1 ring-indigo-500/30">
            <Box className="h-4 w-4" />
          </div>
          <span className="truncate text-sm font-semibold tracking-tight text-zinc-100">
            {projectTitle || 'Sandbox Studio'}
          </span>
        </div>

        <span className="hidden h-4 w-px shrink-0 bg-zinc-800 md:block" />

        <button
          type="button"
          onClick={onToggleChat}
          title={isChatOpen ? 'Collapse AI chat' : 'Expand AI chat'}
          aria-label={isChatOpen ? 'Collapse AI chat' : 'Expand AI chat'}
          aria-expanded={isChatOpen}
          className={`hidden shrink-0 cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors md:inline-flex xl:hidden ${
            isChatOpen
              ? 'border-zinc-700 bg-zinc-800/90 text-zinc-100'
              : 'border-zinc-800 bg-zinc-900/60 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
          }`}
        >
          {isChatOpen ? (
            <PanelLeftClose className="h-3.5 w-3.5" />
          ) : (
            <PanelLeftOpen className="h-3.5 w-3.5" />
          )}
          <span className="hidden lg:inline">Chat</span>
        </button>
      </div>

      {/* Center: Mode Switcher */}
      <div className="hidden shrink-0 items-center rounded-lg border border-zinc-800 bg-zinc-950/70 p-0.5 md:flex">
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
          <span className="hidden sm:inline">Preview</span>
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
          <span className="hidden sm:inline">Code</span>
        </button>
      </div>

      {/* Right: Actions */}
      <div className="flex shrink-0 items-center gap-1.5 md:gap-2">
        <button
          type="button"
          onClick={onToggleTerminal}
          className={`hidden cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors md:inline-flex ${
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
          aria-label="Open preview in new tab"
          className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-zinc-800 bg-zinc-900/60 text-xs font-medium text-zinc-300 transition-colors hover:border-zinc-700 hover:bg-zinc-800 hover:text-zinc-100 md:h-auto md:w-auto md:gap-1.5 md:px-2.5 md:py-1"
        >
          <ExternalLink className="h-4 w-4 md:h-3.5 md:w-3.5" />
          <span className="hidden md:inline">Open</span>
        </a>

        <button
          type="button"
          onClick={onNewSandbox}
          className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-md border border-indigo-500/30 bg-indigo-500/15 text-xs font-medium text-indigo-300 transition-colors hover:bg-indigo-500/25 hover:text-indigo-200 md:h-auto md:w-auto md:gap-1 md:px-2.5 md:py-1"
          title="Back to projects"
          aria-label="Back to projects"
        >
          <FolderKanban className="h-4 w-4 md:h-3.5 md:w-3.5" />
          <span className="hidden lg:inline">Projects</span>
        </button>
      </div>
    </header>
  )
}
