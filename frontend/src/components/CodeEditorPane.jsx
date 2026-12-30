import {
  Check,
  ChevronDown,
  ChevronRight,
  FileCode2,
  Folder,
  FolderOpen,
  Loader2,
  PanelLeft,
  RefreshCw,
  Save,
  X,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { buildFileTree, getFileAccentColor } from '../lib/fileTree'

function TreeNode({ node, depth, expandedFolders, onToggleFolder, activeFile, onSelectFile }) {
  const isFolder = node.type === 'folder'
  const isExpanded = expandedFolders.has(node.path)
  const isActive = !isFolder && activeFile === node.path

  if (isFolder) {
    return (
      <div>
        <button
          type="button"
          onClick={() => onToggleFolder(node.path)}
          style={{ paddingLeft: `${depth * 12 + 8}px` }}
          className="flex min-h-10 w-full cursor-pointer items-center gap-1.5 rounded px-2 py-2 text-left text-xs text-zinc-300 transition-colors hover:bg-zinc-800/70 md:min-h-0 md:py-1"
        >
          {isExpanded ? (
            <ChevronDown className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
          )}
          {isExpanded ? (
            <FolderOpen className="h-3.5 w-3.5 shrink-0 text-indigo-400" />
          ) : (
            <Folder className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
          )}
          <span className="truncate">{node.name}</span>
        </button>

        {isExpanded && node.children && (
          <div>
            {node.children.map((child) => (
              <TreeNode
                key={child.path}
                node={child}
                depth={depth + 1}
                expandedFolders={expandedFolders}
                onToggleFolder={onToggleFolder}
                activeFile={activeFile}
                onSelectFile={onSelectFile}
              />
            ))}
          </div>
        )}
      </div>
    )
  }

  return (
    <button
      type="button"
      onClick={() => onSelectFile(node.path)}
      style={{ paddingLeft: `${depth * 12 + 24}px` }}
      className={`flex min-h-10 w-full cursor-pointer items-center gap-1.5 rounded px-2 py-2 text-left text-xs transition-colors md:min-h-0 md:py-1 ${
        isActive
          ? 'bg-indigo-500/20 text-indigo-200'
          : 'text-zinc-400 hover:bg-zinc-800/70 hover:text-zinc-200'
      }`}
    >
      <FileCode2 className={`h-3.5 w-3.5 shrink-0 ${getFileAccentColor(node.name)}`} />
      <span className="truncate">{node.name}</span>
    </button>
  )
}

export default function CodeEditorPane({
  files,
  isLoadingFiles,
  filesError,
  onRefreshFiles,
  activeFile,
  fileContent,
  savedContent,
  isLoadingFile,
  isSavingFile,
  saveSuccess,
  fileError,
  onSelectFile,
  onChangeContent,
  onSaveFile,
}) {
  const [expandedFolders, setExpandedFolders] = useState(() => new Set(['src', 'public']))
  const [isSidebarOpen, setIsSidebarOpen] = useState(() => !activeFile)
  const tree = useMemo(() => buildFileTree(files), [files])

  const isDirty = activeFile !== null && fileContent !== savedContent

  const lineNumbers = useMemo(() => {
    const count = fileContent ? fileContent.split('\n').length : 1
    return Array.from({ length: count }, (_, idx) => idx + 1)
  }, [fileContent])

  const toggleFolder = (folderPath) => {
    setExpandedFolders((prev) => {
      const next = new Set(prev)
      if (next.has(folderPath)) next.delete(folderPath)
      else next.add(folderPath)
      return next
    })
  }

  const handleKeyDown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
      e.preventDefault()
      if (activeFile && isDirty && !isSavingFile) {
        onSaveFile()
      }
      return
    }

    // Insert 2 spaces on Tab key
    if (e.key === 'Tab') {
      e.preventDefault()
      const textarea = e.target
      const start = textarea.selectionStart
      const end = textarea.selectionEnd
      const nextValue = `${fileContent.substring(0, start)}  ${fileContent.substring(end)}`
      onChangeContent(nextValue)
      requestAnimationFrame(() => {
        textarea.selectionStart = start + 2
        textarea.selectionEnd = start + 2
      })
    }
  }

  const handleSelectFile = (path) => {
    onSelectFile(path)
    setIsSidebarOpen(false)
  }

  return (
    <div className="relative flex h-full min-h-0 w-full min-w-0 overflow-hidden bg-[#0b0b0e]">
      {/* Mobile backdrop for file explorer drawer */}
      {isSidebarOpen && (
        <div
          aria-hidden="true"
          onClick={() => setIsSidebarOpen(false)}
          className="absolute inset-0 z-10 bg-black/50 md:hidden"
        />
      )}

      {/* File explorer sidebar */}
      <aside
        className={`${
          isSidebarOpen
            ? 'absolute inset-y-0 left-0 z-20 flex w-64 max-w-[85%] shadow-2xl'
            : 'hidden'
        } shrink-0 flex-col border-r border-zinc-800/80 bg-[#0d0d10] md:static md:z-auto md:flex md:w-48 md:max-w-none md:shadow-none lg:w-56`}
      >
        <div className="flex min-h-12 shrink-0 items-center justify-between border-b border-zinc-800/80 px-3 md:h-10 md:min-h-0">
          <span className="text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
            Files
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onRefreshFiles}
              disabled={isLoadingFiles}
              title="Refresh file list"
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-100 disabled:opacity-50 md:h-6 md:w-6"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isLoadingFiles ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => setIsSidebarOpen(false)}
              title="Close file explorer"
              aria-label="Close file explorer"
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-100 md:hidden"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-1.5">
          {filesError && (
            <div className="m-1.5 space-y-2 rounded-md border border-red-500/30 bg-red-500/10 p-2 text-[11px] text-red-300">
              <p className="break-words">{filesError}</p>
              <button
                type="button"
                onClick={onRefreshFiles}
                className="inline-flex min-h-10 cursor-pointer items-center gap-1 rounded border border-red-500/40 bg-red-500/15 px-3 py-1 text-[10px] font-medium text-red-200 transition-colors hover:bg-red-500/25 md:min-h-0 md:px-2 md:py-0.5"
              >
                <RefreshCw className="h-2.5 w-2.5" />
                Retry
              </button>
            </div>
          )}

          {isLoadingFiles && files.length === 0 ? (
            <div className="flex items-center justify-center gap-2 py-8 text-xs text-zinc-500">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Loading files...
            </div>
          ) : tree.length === 0 ? (
            <div className="px-2 py-6 text-center text-xs text-zinc-500">No files found</div>
          ) : (
            tree.map((node) => (
              <TreeNode
                key={node.path}
                node={node}
                depth={0}
                expandedFolders={expandedFolders}
                onToggleFolder={toggleFolder}
                activeFile={activeFile}
                onSelectFile={handleSelectFile}
              />
            ))
          )}
        </div>
      </aside>

      {/* Code editor area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Editor toolbar */}
        <div className="flex min-h-12 shrink-0 items-center justify-between gap-2 border-b border-zinc-800/80 bg-[#0d0d10] px-2.5 md:h-10 md:min-h-0 md:px-3">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setIsSidebarOpen((prev) => !prev)}
              title="Toggle file explorer"
              aria-label="Toggle file explorer"
              className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-md border border-zinc-800 bg-zinc-900/60 text-zinc-300 transition-colors hover:bg-zinc-800 hover:text-zinc-100 md:hidden"
            >
              <PanelLeft className="h-4 w-4" />
            </button>
            {activeFile ? (
              <>
                <FileCode2 className={`h-3.5 w-3.5 shrink-0 ${getFileAccentColor(activeFile)}`} />
                <span className="truncate font-mono text-xs text-zinc-200">{activeFile}</span>
                {isDirty && (
                  <span
                    title="Unsaved changes"
                    className="h-2 w-2 shrink-0 rounded-full bg-amber-400"
                  />
                )}
              </>
            ) : (
              <span className="truncate text-xs text-zinc-500">
                Select a file to inspect or edit
              </span>
            )}
          </div>

          {activeFile && (
            <div className="flex shrink-0 items-center gap-2">
              {saveSuccess && (
                <span className="inline-flex items-center gap-1 text-[11px] text-emerald-400">
                  <Check className="h-3 w-3" />
                  <span className="hidden sm:inline">Saved</span>
                </span>
              )}
              <button
                type="button"
                onClick={onSaveFile}
                disabled={!isDirty || isSavingFile || isLoadingFile}
                title="Save file (Ctrl+S)"
                className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-md bg-indigo-500 px-3 py-1 text-xs font-medium text-white transition-colors hover:bg-indigo-400 disabled:cursor-not-allowed disabled:bg-zinc-800 disabled:text-zinc-500 md:min-h-0 md:px-2.5"
              >
                {isSavingFile ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <Save className="h-3 w-3" />
                )}
                Save
              </button>
            </div>
          )}
        </div>

        {/* Editor body */}
        <div className="relative flex-1 overflow-hidden">
          {fileError && (
            <div className="m-3 flex items-start justify-between gap-3 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
              <span className="min-w-0 break-words">{fileError}</span>
              {activeFile && (
                <button
                  type="button"
                  onClick={() => onSelectFile(activeFile)}
                  className="inline-flex min-h-10 shrink-0 cursor-pointer items-center gap-1 rounded border border-red-500/40 bg-red-500/15 px-3 py-1 text-[11px] font-medium text-red-200 transition-colors hover:bg-red-500/25 md:min-h-0 md:px-2 md:py-0.5"
                >
                  <RefreshCw className="h-3 w-3" />
                  Retry
                </button>
              )}
            </div>
          )}

          {!activeFile ? (
            <div className="flex h-full flex-col items-center justify-center px-4 text-center text-zinc-500">
              <FileCode2 className="mb-2 h-8 w-8 text-zinc-700" />
              <p className="text-xs">Choose a file from the explorer to start editing</p>
            </div>
          ) : isLoadingFile ? (
            <div className="flex h-full items-center justify-center gap-2 text-xs text-zinc-400">
              <Loader2 className="h-4 w-4 animate-spin text-indigo-400" />
              Reading {activeFile}...
            </div>
          ) : (
            <div className="flex h-full overflow-auto bg-[#0a0a0d] font-mono text-[12.5px] leading-6">
              {/* Line numbers gutter */}
              <div
                aria-hidden="true"
                className="sticky left-0 min-w-[44px] shrink-0 select-none border-r border-zinc-800/70 bg-[#0d0d10] px-2.5 py-3 text-right text-zinc-600"
              >
                {lineNumbers.map((num) => (
                  <div key={num}>{num}</div>
                ))}
              </div>

              <textarea
                value={fileContent}
                onChange={(e) => onChangeContent(e.target.value)}
                onKeyDown={handleKeyDown}
                spellCheck={false}
                autoCapitalize="off"
                autoCorrect="off"
                style={{
                  minHeight: '100%',
                  height: `${lineNumbers.length * 24 + 24}px`,
                }}
                className="min-w-0 w-full flex-1 resize-none overflow-x-auto overflow-y-hidden whitespace-pre bg-transparent px-4 py-3 font-mono text-[12.5px] leading-6 text-zinc-200 focus:outline-none"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
