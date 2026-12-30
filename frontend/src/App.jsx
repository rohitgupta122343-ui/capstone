import { Code2, Eye, Sparkles, Terminal as TerminalIcon } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import ChatPanel from './components/ChatPanel'
import CodeEditorPane from './components/CodeEditorPane'
import Header from './components/Header'
import LandingScreen from './components/LandingScreen'
import PreviewPane from './components/PreviewPane'
import TerminalPanel from './components/TerminalPanel'
import {
  createProject,
  getProjects,
  invokeAgent,
  listFiles,
  readFile,
  startSandbox,
  updateFile,
} from './lib/api'

const MIN_CHAT_WIDTH = 280
const MAX_CHAT_WIDTH = 600
const MIN_TERMINAL_HEIGHT = 120
const MAX_TERMINAL_HEIGHT = 520

export default function App() {
  // Projects & auth state
  const [projects, setProjects] = useState([])
  const [selectedProjectId, setSelectedProjectId] = useState(null)
  const [isLoadingProjects, setIsLoadingProjects] = useState(true)
  const [projectsError, setProjectsError] = useState('')
  const [isCreatingProject, setIsCreatingProject] = useState(false)
  const [createProjectError, setCreateProjectError] = useState('')
  const [isAuthRequired, setIsAuthRequired] = useState(false)

  // Sandbox session state
  const [sandbox, setSandbox] = useState(null) // { sandboxId, previewUrl, message, projectId, projectTitle }
  const [isStarting, setIsStarting] = useState(false)
  const [startError, setStartError] = useState('')

  // Workspace layout state
  const [activeTab, setActiveTab] = useState('preview') // 'preview' | 'code'
  const [mobileTab, setMobileTab] = useState('chat') // 'chat' | 'preview' | 'code' | 'terminal'
  const [isChatOpen, setIsChatOpen] = useState(true)
  const [isTerminalOpen, setIsTerminalOpen] = useState(true)
  const [terminalStatus, setTerminalStatus] = useState('connecting')
  const [chatWidth, setChatWidth] = useState(380)
  const [terminalHeight, setTerminalHeight] = useState(230)
  const [previewReloadKey, setPreviewReloadKey] = useState(0)

  // File explorer & editor state
  const [files, setFiles] = useState([])
  const [isLoadingFiles, setIsLoadingFiles] = useState(false)
  const [filesError, setFilesError] = useState('')
  const [activeFile, setActiveFile] = useState(null)
  const [fileContent, setFileContent] = useState('')
  const [savedContent, setSavedContent] = useState('')
  const [isLoadingFile, setIsLoadingFile] = useState(false)
  const [isSavingFile, setIsSavingFile] = useState(false)
  const [saveSuccess, setSaveSuccess] = useState(false)
  const [fileError, setFileError] = useState('')

  // Chat & SSE streaming state
  const [messages, setMessages] = useState([])
  const [isStreaming, setIsStreaming] = useState(false)
  const abortControllerRef = useRef(null)
  const activeFileRef = useRef(null)

  useEffect(() => {
    activeFileRef.current = activeFile
  }, [activeFile])

  // Drag-resize refs
  const workspaceRef = useRef(null)
  const rightPaneRef = useRef(null)
  const dragStateRef = useRef(null)

  const sandboxId = sandbox?.sandboxId ?? null

  const applyProjectsList = useCallback((list) => {
    setProjects(list)
    setIsAuthRequired(false)
    setSelectedProjectId((prev) => {
      if (prev && list.some((project) => project._id === prev)) {
        return prev
      }
      return list[0]?._id ?? null
    })
  }, [])

  const applyProjectsError = useCallback((err) => {
    if (err?.status === 401) {
      setIsAuthRequired(true)
    }
    setProjectsError(err?.message || 'Failed to load projects')
  }, [])

  const loadProjects = useCallback(async () => {
    setIsLoadingProjects(true)
    setProjectsError('')
    try {
      const list = await getProjects()
      applyProjectsList(list)
    } catch (err) {
      applyProjectsError(err)
    } finally {
      setIsLoadingProjects(false)
    }
  }, [applyProjectsList, applyProjectsError])

  useEffect(() => {
    let active = true
    getProjects()
      .then((list) => {
        if (active) applyProjectsList(list)
      })
      .catch((err) => {
        if (active) applyProjectsError(err)
      })
      .finally(() => {
        if (active) setIsLoadingProjects(false)
      })

    return () => {
      active = false
    }
  }, [applyProjectsList, applyProjectsError])

  const refreshFiles = useCallback(
    async (sandboxIdOverride) => {
      const id = sandboxIdOverride ?? sandboxId
      if (!id) return
      setIsLoadingFiles(true)
      setFilesError('')
      try {
        const list = await listFiles(id)
        setFiles(list)
      } catch (err) {
        setFilesError(err?.message || 'Could not load project files')
      } finally {
        setIsLoadingFiles(false)
      }
    },
    [sandboxId],
  )

  const loadFile = useCallback(
    async (filePath, sandboxIdOverride) => {
      const id = sandboxIdOverride ?? sandboxId
      if (!id || !filePath) return
      setActiveFile(filePath)
      setIsLoadingFile(true)
      setFileError('')
      setSaveSuccess(false)
      try {
        const content = await readFile(id, filePath)
        setFileContent(content)
        setSavedContent(content)
      } catch (err) {
        setFileError(err?.message || `Failed to read ${filePath}`)
        setFileContent('')
        setSavedContent('')
      } finally {
        setIsLoadingFile(false)
      }
    },
    [sandboxId],
  )

  const handleSaveFile = useCallback(async () => {
    if (!sandboxId || !activeFile) return
    setIsSavingFile(true)
    setFileError('')
    setSaveSuccess(false)
    try {
      await updateFile(sandboxId, activeFile, fileContent)
      setSavedContent(fileContent)
      setSaveSuccess(true)
      setPreviewReloadKey((k) => k + 1)
      setTimeout(() => setSaveSuccess(false), 1800)
    } catch (err) {
      setFileError(err?.message || `Failed to save ${activeFile}`)
    } finally {
      setIsSavingFile(false)
    }
  }, [sandboxId, activeFile, fileContent])

  const handleCreateProject = useCallback(async (title) => {
    setIsCreatingProject(true)
    setCreateProjectError('')
    setStartError('')
    try {
      const data = await createProject(title)
      const created = data.project
      setIsAuthRequired(false)
      setProjects((prev) => [created, ...prev.filter((project) => project._id !== created._id)])
      setSelectedProjectId(created._id)
      return created
    } catch (err) {
      if (err?.status === 401) {
        setIsAuthRequired(true)
      }
      setCreateProjectError(err?.message || 'Failed to create project')
      return null
    } finally {
      setIsCreatingProject(false)
    }
  }, [])

  const handleStartSandbox = async (projectIdOverride) => {
    const targetProjectId =
      typeof projectIdOverride === 'string' ? projectIdOverride : selectedProjectId

    if (!targetProjectId) {
      setStartError('Please create or select a project before starting a sandbox.')
      return
    }

    setIsStarting(true)
    setStartError('')
    try {
      const data = await startSandbox(targetProjectId)
      const targetProject = projects.find((project) => project._id === targetProjectId)
      setIsAuthRequired(false)
      setSelectedProjectId(targetProjectId)
      setSandbox({
        ...data,
        projectId: targetProjectId,
        projectTitle: targetProject?.title ?? '',
      })
      setMessages([])
      setFiles([])
      setActiveFile(null)
      setFileContent('')
      setSavedContent('')
      setActiveTab('preview')
      setMobileTab('chat')
      setIsChatOpen(true)
      setIsTerminalOpen(true)
      setPreviewReloadKey((k) => k + 1)
      refreshFiles(data.sandboxId)
    } catch (err) {
      if (err?.status === 401) {
        setIsAuthRequired(true)
      }
      setStartError(err?.message || 'Failed to start sandbox')
    } finally {
      setIsStarting(false)
    }
  }

  const handleNewSandbox = () => {
    abortControllerRef.current?.abort()
    setIsStreaming(false)
    setSandbox(null)
    setMessages([])
    setFiles([])
    setActiveFile(null)
    setFileContent('')
    setSavedContent('')
    setFilesError('')
    setFileError('')
    setStartError('')
    loadProjects()
  }

  const handleSendPrompt = useCallback(
    (promptText) => {
      if (!sandboxId || isStreaming) return

      const userMsgId = `u-${Date.now()}`
      const assistantMsgId = `a-${Date.now() + 1}`

      setMessages((prev) => [
        ...prev,
        { id: userMsgId, role: 'user', content: promptText },
        { id: assistantMsgId, role: 'assistant', events: [], isStreaming: true, error: null },
      ])
      setIsStreaming(true)

      const controller = new AbortController()
      abortControllerRef.current = controller

      let sawEvent = false

      invokeAgent({
        message: promptText,
        projectId: sandboxId,
        signal: controller.signal,
        onEvent: (event) => {
          sawEvent = true
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMsgId ? { ...m, events: [...(m.events ?? []), event] } : m,
            ),
          )
        },
        onDone: () => {
          setMessages((prev) =>
            prev.map((m) => (m.id === assistantMsgId ? { ...m, isStreaming: false } : m)),
          )
          setIsStreaming(false)
          abortControllerRef.current = null

          // Refresh files list & reload currently open file / preview after agent run
          refreshFiles(sandboxId)
          const currentOpenFile = activeFileRef.current
          if (currentOpenFile) {
            loadFile(currentOpenFile, sandboxId)
          }
          if (sawEvent && !controller.signal.aborted) {
            setPreviewReloadKey((k) => k + 1)
          }
        },
        onError: (err) => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMsgId
                ? { ...m, isStreaming: false, error: err?.message || 'Agent request failed' }
                : m,
            ),
          )
          setIsStreaming(false)
          abortControllerRef.current = null
        },
      })
    },
    [sandboxId, isStreaming, refreshFiles, loadFile],
  )

  const handleStopStreaming = useCallback(() => {
    abortControllerRef.current?.abort()
    abortControllerRef.current = null
    setIsStreaming(false)
  }, [])

  // Handle pointer dragging for split pane resizing
  useEffect(() => {
    const onPointerMove = (e) => {
      const drag = dragStateRef.current
      if (!drag) return

      if (drag.type === 'chat' && workspaceRef.current) {
        const rect = workspaceRef.current.getBoundingClientRect()
        const nextWidth = Math.min(MAX_CHAT_WIDTH, Math.max(MIN_CHAT_WIDTH, e.clientX - rect.left))
        setChatWidth(nextWidth)
      } else if (drag.type === 'terminal' && rightPaneRef.current) {
        const rect = rightPaneRef.current.getBoundingClientRect()
        const nextHeight = Math.min(
          MAX_TERMINAL_HEIGHT,
          Math.max(MIN_TERMINAL_HEIGHT, rect.bottom - e.clientY),
        )
        setTerminalHeight(nextHeight)
      }
    }

    const onPointerUp = () => {
      if (dragStateRef.current) {
        dragStateRef.current = null
        document.body.style.userSelect = ''
        document.body.style.cursor = ''
      }
    }

    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', onPointerUp)
    return () => {
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onPointerUp)
    }
  }, [])

  const handleStartDrag = useCallback((type, e) => {
    e.preventDefault()
    dragStateRef.current = { type }
    document.body.style.userSelect = 'none'
    document.body.style.cursor = type === 'chat' ? 'col-resize' : 'row-resize'
  }, [])

  const handleMobileTabChange = useCallback((tab) => {
    setMobileTab(tab)
    if (tab === 'preview' || tab === 'code') {
      setActiveTab(tab)
    }
  }, [])

  // Abort SSE stream on unmount
  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort()
    }
  }, [])

  if (!sandbox) {
    return (
      <LandingScreen
        projects={projects}
        selectedProjectId={selectedProjectId}
        onSelectProject={(projectId) => {
          setSelectedProjectId(projectId)
          setStartError('')
        }}
        isLoadingProjects={isLoadingProjects}
        projectsError={projectsError}
        onRefreshProjects={loadProjects}
        onCreateProject={handleCreateProject}
        isCreatingProject={isCreatingProject}
        createProjectError={createProjectError}
        isAuthRequired={isAuthRequired}
        onStart={handleStartSandbox}
        isStarting={isStarting}
        error={startError}
      />
    )
  }

  const mobileStatusDotColor =
    terminalStatus === 'connected'
      ? 'bg-emerald-400'
      : terminalStatus === 'connecting'
        ? 'bg-amber-400 animate-pulse'
        : 'bg-zinc-500'

  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-[#09090b]">
      <Header
        projectTitle={sandbox.projectTitle}
        sandboxId={sandbox.sandboxId}
        previewUrl={sandbox.previewUrl}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        isChatOpen={isChatOpen}
        onToggleChat={() => setIsChatOpen((prev) => !prev)}
        isTerminalOpen={isTerminalOpen}
        onToggleTerminal={() => setIsTerminalOpen((prev) => !prev)}
        terminalStatus={terminalStatus}
        onNewSandbox={handleNewSandbox}
      />

      {/* Mobile Tab Switcher */}
      <nav
        aria-label="Workspace views"
        className="flex shrink-0 border-b border-zinc-800/80 bg-[#0d0d10] md:hidden"
      >
        {[
          { id: 'chat', label: 'AI Chat', icon: Sparkles },
          { id: 'preview', label: 'Preview', icon: Eye },
          { id: 'code', label: 'Code', icon: Code2 },
          { id: 'terminal', label: 'Terminal', icon: TerminalIcon },
        ].map(({ id, label, icon: Icon }) => {
          const isActive = mobileTab === id
          return (
            <button
              key={id}
              type="button"
              onClick={() => handleMobileTabChange(id)}
              className={`inline-flex min-h-11 flex-1 cursor-pointer items-center justify-center gap-1.5 border-b-2 px-2 text-xs font-medium transition-colors ${
                isActive
                  ? 'border-indigo-500 bg-zinc-900/60 text-zinc-100'
                  : 'border-transparent text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {id === 'terminal' && (
                <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${mobileStatusDotColor}`} />
              )}
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{label}</span>
            </button>
          )
        })}
      </nav>

      {/* Main Split Workspace */}
      <div ref={workspaceRef} className="flex min-h-0 min-w-0 flex-1 overflow-hidden">
        {/* Left AI Chat Pane */}
        <div
          style={{ '--chat-width': `${chatWidth}px` }}
          className={`${
            mobileTab === 'chat' ? 'flex w-full flex-col' : 'hidden'
          } ${
            isChatOpen
              ? 'md:block md:w-72 lg:w-80 xl:w-[var(--chat-width)]'
              : 'md:hidden xl:block xl:w-[var(--chat-width)]'
          } h-full shrink-0 border-zinc-800/80 md:border-r`}
        >
          <ChatPanel
            messages={messages}
            isStreaming={isStreaming}
            onSend={handleSendPrompt}
            onStop={handleStopStreaming}
            onCollapse={() => setIsChatOpen(false)}
          />
        </div>

        {/* Vertical Resize Handle */}
        <div
          role="separator"
          aria-orientation="vertical"
          onPointerDown={(e) => handleStartDrag('chat', e)}
          className="resize-handle-x hidden w-1 shrink-0 bg-transparent transition-colors hover:bg-indigo-500/60 xl:block"
        />

        {/* Right Pane: Preview/Code + Terminal */}
        <div
          ref={rightPaneRef}
          className={`${
            mobileTab === 'chat' ? 'hidden md:flex' : 'flex'
          } min-w-0 flex-1 flex-col overflow-hidden`}
        >
          {/* Top Preview / Code Editor */}
          <div
            className={`${
              mobileTab === 'terminal' ? 'hidden md:block' : 'block'
            } min-h-0 flex-1 overflow-hidden`}
          >
            {activeTab === 'preview' ? (
              <PreviewPane
                previewUrl={sandbox.previewUrl}
                reloadKey={previewReloadKey}
                onReload={() => setPreviewReloadKey((k) => k + 1)}
              />
            ) : (
              <CodeEditorPane
                files={files}
                isLoadingFiles={isLoadingFiles}
                filesError={filesError}
                onRefreshFiles={() => refreshFiles(sandbox.sandboxId)}
                activeFile={activeFile}
                fileContent={fileContent}
                savedContent={savedContent}
                isLoadingFile={isLoadingFile}
                isSavingFile={isSavingFile}
                saveSuccess={saveSuccess}
                fileError={fileError}
                onSelectFile={(path) => loadFile(path, sandbox.sandboxId)}
                onChangeContent={setFileContent}
                onSaveFile={handleSaveFile}
              />
            )}
          </div>

          {/* Horizontal Resize Handle + Terminal (kept mounted to preserve shell history) */}
          <div
            role="separator"
            aria-orientation="horizontal"
            onPointerDown={(e) => handleStartDrag('terminal', e)}
            className={`resize-handle-y h-1 shrink-0 border-t border-zinc-800/80 bg-transparent transition-colors hover:bg-indigo-500/60 ${
              isTerminalOpen ? 'hidden md:block' : 'hidden'
            }`}
          />
          <div
            style={{ '--terminal-height': `${terminalHeight}px` }}
            className={`${
              mobileTab === 'terminal' ? 'flex min-h-0 flex-1 flex-col overflow-hidden' : 'hidden'
            } ${
              isTerminalOpen
                ? 'md:block md:h-[var(--terminal-height)] md:flex-none md:shrink-0 md:overflow-hidden'
                : 'md:hidden'
            }`}
          >
            <TerminalPanel
              sandboxId={sandbox.sandboxId}
              onClose={() => setIsTerminalOpen(false)}
              onStatusChange={setTerminalStatus}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
