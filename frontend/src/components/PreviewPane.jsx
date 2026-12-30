import {
  AlertTriangle,
  ExternalLink,
  Globe,
  Loader2,
  Monitor,
  RotateCw,
  Smartphone,
  Tablet,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'

const VIEWPORTS = [
  { id: 'desktop', label: 'Desktop', icon: Monitor, width: '100%' },
  { id: 'tablet', label: 'Tablet', icon: Tablet, width: '768px' },
  { id: 'mobile', label: 'Mobile', icon: Smartphone, width: '390px' },
]

const LOAD_TIMEOUT_MS = 8000
const RETRY_INTERVAL_MS = 3000
const MAX_AUTO_RETRIES = 6

export default function PreviewPane({ previewUrl, reloadKey, onReload }) {
  const [viewport, setViewport] = useState('desktop')
  const [status, setStatus] = useState('loading') // 'loading' | 'ready' | 'timeout' | 'error'
  const [autoRetry, setAutoRetry] = useState(false)
  const [retryCount, setRetryCount] = useState(0)

  const currentViewport = VIEWPORTS.find((v) => v.id === viewport) ?? VIEWPORTS[0]
  const isLoading = status === 'loading'

  const triggerReload = useCallback(() => {
    setStatus('loading')
    onReload()
  }, [onReload])

  // Detect when iframe takes too long to finish loading (e.g., dev server still booting)
  useEffect(() => {
    if (status !== 'loading') return undefined
    const timer = setTimeout(() => {
      setStatus((prev) => (prev === 'loading' ? 'timeout' : prev))
    }, LOAD_TIMEOUT_MS)
    return () => clearTimeout(timer)
  }, [status, reloadKey, previewUrl])

  // Automatic retry loop when enabled or when iframe fails with an error
  useEffect(() => {
    if (!autoRetry || retryCount >= MAX_AUTO_RETRIES) return undefined

    const timer = setTimeout(() => {
      const nextCount = retryCount + 1
      setRetryCount(nextCount)
      if (nextCount >= MAX_AUTO_RETRIES) {
        setAutoRetry(false)
      }
      triggerReload()
    }, RETRY_INTERVAL_MS)

    return () => clearTimeout(timer)
  }, [autoRetry, retryCount, triggerReload])

  const handleManualReload = () => {
    setRetryCount(0)
    triggerReload()
  }

  const handleToggleAutoRetry = () => {
    setAutoRetry((prev) => {
      const next = !prev
      if (next) {
        setRetryCount(0)
        triggerReload()
      }
      return next
    })
  }

  const handleIframeLoad = () => {
    setStatus('ready')
  }

  const handleIframeError = () => {
    setStatus('error')
    if (retryCount < MAX_AUTO_RETRIES) {
      setAutoRetry(true)
    }
  }

  return (
    <div className="flex h-full min-h-0 w-full min-w-0 flex-col bg-[#09090b]">
      {/* Browser toolbar */}
      <div className="flex min-h-12 shrink-0 items-center gap-1.5 border-b border-zinc-800/80 bg-[#0d0d10] px-2 md:h-10 md:min-h-0 md:gap-2 md:px-3">
        <button
          type="button"
          onClick={handleManualReload}
          title="Reload preview"
          className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-md text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-100 md:h-7 md:w-7"
        >
          <RotateCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin text-indigo-400' : ''}`} />
        </button>

        {/* Address bar */}
        <div className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-md border border-zinc-800 bg-zinc-950/80 px-2.5 md:h-7">
          <Globe
            className={`h-3 w-3 shrink-0 ${
              status === 'error'
                ? 'text-red-400'
                : status === 'timeout' || isLoading
                  ? 'text-amber-400'
                  : 'text-emerald-400'
            }`}
          />
          <span className="truncate font-mono text-[11px] text-zinc-300">{previewUrl}</span>
        </div>

        {/* Auto-retry toggle for warming-up preview servers */}
        <button
          type="button"
          onClick={handleToggleAutoRetry}
          title="Automatically retry loading preview every 3s until ready"
          className={`inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-md border px-2.5 text-[11px] font-medium transition-colors md:h-7 md:px-2 ${
            autoRetry
              ? 'border-indigo-500/40 bg-indigo-500/20 text-indigo-300'
              : 'border-zinc-800 bg-zinc-900/60 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
          }`}
        >
          {autoRetry && <Loader2 className="h-3 w-3 animate-spin" />}
          <span>{autoRetry ? `Retrying (${retryCount}/${MAX_AUTO_RETRIES})` : 'Auto-retry'}</span>
        </button>

        {/* Viewport selector */}
        <div className="hidden items-center rounded-md border border-zinc-800 bg-zinc-950/60 p-0.5 sm:flex">
          {VIEWPORTS.map((vp) => {
            const Icon = vp.icon
            const active = vp.id === viewport
            return (
              <button
                key={vp.id}
                type="button"
                onClick={() => setViewport(vp.id)}
                title={`${vp.label} view`}
                className={`inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded transition-colors ${
                  active ? 'bg-zinc-800 text-zinc-100' : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
              </button>
            )
          })}
        </div>

        <a
          href={previewUrl}
          target="_blank"
          rel="noopener noreferrer"
          title="Open preview in new tab"
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-100 md:h-7 md:w-7"
        >
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>

      {/* Warning banner when preview is slow or failed to load */}
      {(status === 'timeout' || status === 'error') && (
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
          <div className="flex min-w-0 items-center gap-2">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-400" />
            <span className="truncate">
              {status === 'error'
                ? `Preview at ${previewUrl} isn't ready yet.`
                : `Preview at ${previewUrl} is still starting up...`}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleManualReload}
              className="inline-flex min-h-10 cursor-pointer items-center gap-1 rounded border border-amber-500/40 bg-amber-500/20 px-3 py-1 text-[11px] font-medium text-amber-100 transition-colors hover:bg-amber-500/30 md:min-h-0 md:px-2.5"
            >
              <RotateCw className="h-3 w-3" />
              Retry Now
            </button>
            {!autoRetry && (
              <button
                type="button"
                onClick={handleToggleAutoRetry}
                className="min-h-10 cursor-pointer rounded border border-zinc-700 bg-zinc-900/80 px-3 py-1 text-[11px] text-zinc-200 transition-colors hover:bg-zinc-800 md:min-h-0 md:px-2.5"
              >
                Auto-retry
              </button>
            )}
          </div>
        </div>
      )}

      {/* Iframe host */}
      <div className="relative flex w-full min-w-0 flex-1 items-start justify-center overflow-auto bg-zinc-950 p-0">
        {isLoading && (
          <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-0.5 overflow-hidden bg-zinc-800">
            <div className="h-full w-1/3 animate-pulse bg-indigo-500" />
          </div>
        )}

        <div
          style={{ width: currentViewport.width }}
          className={`h-full max-w-full bg-white transition-all duration-200 ${
            viewport !== 'desktop'
              ? 'my-3 h-[calc(100%-1.5rem)] overflow-hidden rounded-lg border border-zinc-800 shadow-2xl'
              : ''
          }`}
        >
          <iframe
            key={reloadKey}
            src={previewUrl}
            title="Sandbox Preview"
            onLoad={handleIframeLoad}
            onError={handleIframeError}
            sandbox="allow-scripts allow-same-origin allow-forms allow-modals allow-popups allow-downloads"
            className="h-full w-full border-0 bg-white"
          />
        </div>
      </div>
    </div>
  )
}
