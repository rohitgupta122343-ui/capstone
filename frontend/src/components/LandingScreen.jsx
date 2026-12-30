import {
  ArrowRight,
  CheckCircle2,
  Code2,
  FolderKanban,
  FolderPlus,
  Loader2,
  LogIn,
  Play,
  RotateCw,
  Sparkles,
  Terminal,
} from 'lucide-react'
import { useState } from 'react'

export default function LandingScreen({
  projects,
  selectedProjectId,
  onSelectProject,
  isLoadingProjects,
  projectsError,
  onRefreshProjects,
  onCreateProject,
  isCreatingProject,
  createProjectError,
  isAuthRequired,
  onStart,
  isStarting,
  error,
}) {
  const [title, setTitle] = useState('')

  const selectedProject = projects.find((project) => project._id === selectedProjectId) ?? null

  const handleCreateSubmit = async (e) => {
    e.preventDefault()
    const trimmed = title.trim()
    if (!trimmed || isCreatingProject) return
    const created = await onCreateProject(trimmed)
    if (created) {
      setTitle('')
    }
  }

  return (
    <div className="relative h-full w-full overflow-x-hidden overflow-y-auto bg-[#09090b] bg-grid-pattern px-4 py-6 sm:px-6 sm:py-10">
      {/* Subtle radial glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -top-40 left-1/2 h-[520px] w-[780px] -translate-x-1/2 rounded-full bg-indigo-600/15 blur-[120px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed right-1/4 bottom-0 h-[300px] w-[420px] rounded-full bg-violet-600/10 blur-[100px]"
      />

      <div className="relative z-10 mx-auto flex min-h-full w-full max-w-3xl flex-col items-center justify-center text-center">
        {/* Badge */}
        <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900/80 px-3.5 py-1.5 text-xs font-medium text-zinc-300 shadow-sm backdrop-blur">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
          Isolated Cloud Sandbox Environment
        </div>

        {/* Title */}
        <h1 className="text-3xl font-semibold tracking-tight text-zinc-50 sm:text-5xl">
          Build frontends with AI in a{' '}
          <span className="bg-gradient-to-r from-indigo-400 via-violet-400 to-sky-400 bg-clip-text text-transparent">
            live sandbox
          </span>
        </h1>

        <p className="mt-4 max-w-xl text-sm leading-relaxed text-zinc-400 sm:text-base">
          Create or select a project, spin up an isolated React + Vite workspace, chat with the AI
          agent, edit files directly, and preview changes live.
        </p>

        {/* Project Workspace Panel */}
        <div className="mt-8 w-full rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-4 text-left shadow-2xl backdrop-blur-md sm:p-5">
          {isAuthRequired ? (
            <div className="flex flex-col items-center justify-between gap-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-5 text-center sm:flex-row sm:text-left">
              <div>
                <h2 className="text-sm font-semibold text-amber-200">Authentication required</h2>
                <p className="mt-1 text-xs text-amber-200/80">
                  Your session cookie is missing or expired. Sign in to load your projects and start
                  a sandbox.
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <a
                  href="/api/auth/google"
                  className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-indigo-500 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-400 sm:min-h-0"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  Sign in with Google
                </a>
                <button
                  type="button"
                  onClick={onRefreshProjects}
                  disabled={isLoadingProjects}
                  className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-200 transition-colors hover:bg-zinc-800 disabled:opacity-50 sm:min-h-0"
                >
                  <RotateCw className={`h-3.5 w-3.5 ${isLoadingProjects ? 'animate-spin' : ''}`} />
                  Retry
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Create Project Form */}
              <form onSubmit={handleCreateSubmit} className="flex flex-col gap-2 sm:flex-row">
                <div className="relative flex-1">
                  <FolderPlus className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="New project title (e.g. SaaS Dashboard)"
                    disabled={isCreatingProject || isStarting}
                    className="h-10 w-full rounded-xl border border-zinc-800 bg-zinc-950/90 pr-3 pl-9 text-sm text-zinc-100 placeholder-zinc-500 transition-colors focus:border-indigo-500/60 focus:outline-none disabled:opacity-60"
                  />
                </div>
                <button
                  type="submit"
                  disabled={!title.trim() || isCreatingProject || isStarting}
                  className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl border border-indigo-500/40 bg-indigo-500/20 px-4 text-xs font-semibold text-indigo-200 transition-colors hover:bg-indigo-500/30 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isCreatingProject ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    <>
                      <FolderPlus className="h-3.5 w-3.5" />
                      Create Project
                    </>
                  )}
                </button>
              </form>

              {createProjectError && (
                <div className="mt-3 rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300">
                  <span className="font-medium text-red-200">Unable to create project: </span>
                  {createProjectError}
                </div>
              )}

              {/* Projects List Header */}
              <div className="mt-5 flex items-center justify-between border-b border-zinc-800/80 pb-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold tracking-wide text-zinc-300 uppercase">
                  <FolderKanban className="h-3.5 w-3.5 text-indigo-400" />
                  Your Projects
                  <span className="rounded-full bg-zinc-800 px-2 py-0.5 font-mono text-[10px] font-normal text-zinc-400">
                    {projects.length}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={onRefreshProjects}
                  disabled={isLoadingProjects || isStarting}
                  className="inline-flex min-h-10 cursor-pointer items-center gap-1 rounded-md px-3 py-1 text-[11px] font-medium text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-200 disabled:opacity-50 sm:min-h-0 sm:px-2"
                >
                  <RotateCw className={`h-3 w-3 ${isLoadingProjects ? 'animate-spin' : ''}`} />
                  Refresh
                </button>
              </div>

              {/* Projects List Body */}
              {projectsError ? (
                <div className="mt-3 rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-3 text-xs text-red-300">
                  <p className="font-medium text-red-200">Unable to load projects</p>
                  <p className="mt-1 break-words text-red-300/90">{projectsError}</p>
                </div>
              ) : isLoadingProjects && projects.length === 0 ? (
                <div className="flex items-center justify-center gap-2 py-8 text-xs text-zinc-400">
                  <Loader2 className="h-4 w-4 animate-spin text-indigo-400" />
                  Loading your projects...
                </div>
              ) : projects.length === 0 ? (
                <div className="py-7 text-center text-xs text-zinc-500">
                  No projects found yet. Create a project above to start a sandbox.
                </div>
              ) : (
                <div className="mt-3 max-h-56 space-y-2 overflow-y-auto pr-1">
                  {projects.map((project) => {
                    const isSelected = project._id === selectedProjectId
                    return (
                      <div
                        key={project._id}
                        role="button"
                        tabIndex={0}
                        onClick={() => !isStarting && onSelectProject(project._id)}
                        onKeyDown={(e) => {
                          if ((e.key === 'Enter' || e.key === ' ') && !isStarting) {
                            e.preventDefault()
                            onSelectProject(project._id)
                          }
                        }}
                        className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 transition-all ${
                          isSelected
                            ? 'border-indigo-500/60 bg-indigo-500/10 shadow-[0_0_0_1px_rgba(99,102,241,0.2)]'
                            : 'border-zinc-800/80 bg-zinc-950/60 hover:border-zinc-700 hover:bg-zinc-900/80'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <CheckCircle2
                            className={`h-4 w-4 shrink-0 ${
                              isSelected ? 'text-indigo-400' : 'text-zinc-700'
                            }`}
                          />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-zinc-100">
                              {project.title}
                            </p>
                            <p className="truncate font-mono text-[11px] text-zinc-500">
                              {project._id}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            onStart(project._id)
                          }}
                          disabled={isStarting}
                          className="inline-flex min-h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-800/80 px-3 py-1.5 text-[11px] font-medium text-zinc-200 transition-colors hover:border-indigo-500/50 hover:bg-indigo-500 hover:text-white disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-0 sm:px-2.5"
                        >
                          <Play className="h-3 w-3 fill-current" />
                          Launch
                        </button>
                      </div>
                    )
                  })}
                </div>
              )}

              {/* Primary CTA */}
              <div className="mt-5 flex flex-col items-center justify-between gap-3 border-t border-zinc-800/80 pt-4 sm:flex-row">
                <p className="text-xs text-zinc-400">
                  {selectedProject ? (
                    <>
                      Selected:{' '}
                      <span className="font-medium text-zinc-200">{selectedProject.title}</span>
                    </>
                  ) : (
                    'Select or create a project to launch its sandbox'
                  )}
                </p>

                <button
                  type="button"
                  onClick={() => onStart(selectedProjectId)}
                  disabled={!selectedProjectId || isStarting}
                  className="group inline-flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-xl bg-indigo-500 px-6 py-3 text-sm font-semibold text-white shadow-[0_0_0_1px_rgba(129,140,248,0.4),0_12px_32px_-8px_rgba(99,102,241,0.65)] transition-all hover:bg-indigo-400 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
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
              </div>

              {isStarting && (
                <p className="mt-3 text-right text-xs text-zinc-500">
                  Calling <code className="text-zinc-400">POST /api/sandbox/start</code> and
                  preparing preview server...
                </p>
              )}
            </>
          )}
        </div>

        {/* Sandbox Error banner */}
        {error && (
          <div className="mt-4 w-full rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-left text-xs text-red-300">
            <p className="font-medium text-red-200">Unable to create sandbox</p>
            <p className="mt-1 break-words text-red-300/90">{error}</p>
          </div>
        )}

        {/* Feature cards */}
        <div className="mt-10 grid w-full grid-cols-1 gap-3 text-left sm:grid-cols-3">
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
