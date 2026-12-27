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

  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-[#09090b]">
      <Header
        projectTitle={sandbox.projectTitle}
        sandboxId={sandbox.sandboxId}
        previewUrl={sandbox.previewUrl}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        isTerminalOpen={isTerminalOpen}
        onToggleTerminal={() => setIsTerminalOpen((prev) => !prev)}
        terminalStatus={terminalStatus}
        onNewSandbox={handleNewSandbox}
      />

      {/* Main Split Workspace */}
      <div ref={workspaceRef} className="flex min-h-0 flex-1 overflow-hidden">
        {/* Left AI Chat Pane */}
        <div
          style={{ width: `${chatWidth}px` }}
          className="h-full shrink-0 border-r border-zinc-800/80"
        >
          <ChatPanel
            messages={messages}
            isStreaming={isStreaming}
            onSend={handleSendPrompt}
            onStop={handleStopStreaming}
          />
        </div>

        {/* Vertical Resize Handle */}
        <div
          role="separator"
          aria-orientation="vertical"
          onPointerDown={(e) => handleStartDrag('chat', e)}
          className="resize-handle-x w-1 shrink-0 bg-transparent transition-colors hover:bg-indigo-500/60"
        />

        {/* Right Pane: Preview/Code + Terminal */}
        <div ref={rightPaneRef} className="flex min-w-0 flex-1 flex-col overflow-hidden">
          {/* Top Preview / Code Editor */}
          <div className="min-h-0 flex-1 overflow-hidden">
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
              isTerminalOpen ? '' : 'hidden'
            }`}
          />
          <div
            style={{ height: `${terminalHeight}px` }}
            className={isTerminalOpen ? 'shrink-0 overflow-hidden' : 'hidden'}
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
