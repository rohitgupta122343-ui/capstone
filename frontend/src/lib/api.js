/**
 * All API requests go through the Vite dev proxy configured in vite.config.js:
 * - /api/*                          -> http://localhost/api/*
 * - /agent/<sandboxId>/*            -> http://127.0.0.1/* (Host: <sandboxId>.agent.localhost)
 * - /socket-proxy/<sandboxId>/...   -> http://127.0.0.1/* (Host: <sandboxId>.agent.localhost, ws: true)
 */

export function getAgentBaseUrl(sandboxId) {
  return `/agent/${sandboxId}`
}

export function getAgentHost(sandboxId) {
  return `${sandboxId}.agent.localhost`
}

export function getTerminalSocketPath(sandboxId) {
  return `/socket-proxy/${sandboxId}/socket.io`
}

function extractErrorDetail(rawText) {
  const trimmed = (rawText || '').trim()
  if (!trimmed) return ''

  try {
    const parsed = JSON.parse(trimmed)
    if (typeof parsed === 'string') return parsed
    if (parsed && typeof parsed === 'object') {
      return parsed.message || parsed.error || parsed.detail || trimmed
    }
  } catch {
    // Plain text error body
  }

  return trimmed
}

async function createHttpError(method, endpoint, response) {
  const errorText = await response.text().catch(() => '')
  const detail = extractErrorDetail(errorText)
  const statusLabel = `HTTP ${response.status}${response.statusText ? ` ${response.statusText}` : ''}`
  const summary = `${method} ${endpoint} failed (${statusLabel})`
  const err = new Error(detail ? `${summary}: ${detail}` : summary)
  err.status = response.status
  err.endpoint = `${method} ${endpoint}`
  return err
}

function createNetworkError(method, endpoint, err) {
  const detail = err?.message || 'Network request failed'
  const wrapped = new Error(`${method} ${endpoint} failed: ${detail}`)
  wrapped.endpoint = `${method} ${endpoint}`
  return wrapped
}

/**
 * Create a new sandbox instance.
 * Proxied: POST /api/sandbox/start -> http://localhost/api/sandbox/start
 * Returns: { message, sandboxId, previewUrl }
 */
export async function startSandbox() {
  const endpoint = '/api/sandbox/start'
  let response
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
    })
  } catch (err) {
    throw createNetworkError('POST', endpoint, err)
  }

  if (!response.ok) {
    throw await createHttpError('POST', endpoint, response)
  }

  const data = await response.json()
  if (!data.sandboxId || !data.previewUrl) {
    throw new Error(
      `POST ${endpoint} returned HTTP ${response.status} with missing sandboxId or previewUrl`,
    )
  }

  return data
}

/**
 * List all files in the sandbox.
 * Proxied: GET /agent/<sandboxId>/list-files -> http://127.0.0.1/list-files (Host: <sandboxId>.agent.localhost)
 */
export async function listFiles(sandboxId) {
  const endpoint = `${getAgentBaseUrl(sandboxId)}/list-files`
  let response
  try {
    response = await fetch(endpoint, { method: 'GET' })
  } catch (err) {
    throw createNetworkError('GET', endpoint, err)
  }

  if (!response.ok) {
    throw await createHttpError('GET', endpoint, response)
  }

  const data = await response.json()
  return Array.isArray(data.files) ? data.files : []
}

/**
 * Read a single file from the sandbox.
 * Proxied: GET /agent/<sandboxId>/read-files?files=<filePath>
 *
 * Expected shape:
 * {
 *   message: "File contents",
 *   files: [{ "/src/App.css": "..." }]
 * }
 */
export async function readFile(sandboxId, filePath) {
  const normalizedPath = filePath.replace(/^\/+/, '')
  const endpoint = `${getAgentBaseUrl(sandboxId)}/read-files?files=${encodeURIComponent(normalizedPath)}`
  let response
  try {
    response = await fetch(endpoint, { method: 'GET' })
  } catch (err) {
    throw createNetworkError('GET', endpoint, err)
  }

  if (!response.ok) {
    throw await createHttpError('GET', endpoint, response)
  }

  const data = await response.json()
  if (!Array.isArray(data.files) || data.files.length === 0) {
    return ''
  }

  const firstEntry = data.files[0]
  if (typeof firstEntry === 'string') {
    return firstEntry
  }

  if (firstEntry && typeof firstEntry === 'object') {
    // Handle both "/src/App.css" and "src/App.css" keys
    if (Object.prototype.hasOwnProperty.call(firstEntry, `/${normalizedPath}`)) {
      return firstEntry[`/${normalizedPath}`] ?? ''
    }
    if (Object.prototype.hasOwnProperty.call(firstEntry, normalizedPath)) {
      return firstEntry[normalizedPath] ?? ''
    }
    if (Object.prototype.hasOwnProperty.call(firstEntry, filePath)) {
      return firstEntry[filePath] ?? ''
    }
    const keys = Object.keys(firstEntry)
    if (keys.length > 0) {
      return firstEntry[keys[0]] ?? ''
    }
  }

  return ''
}

/**
 * Update a file in the sandbox.
 * Proxied: PATCH /agent/<sandboxId>/update-file -> http://127.0.0.1/update-file
 */
export async function updateFile(sandboxId, filePath, content) {
  const normalizedPath = filePath.replace(/^\/+/, '')
  const endpoint = `${getAgentBaseUrl(sandboxId)}/update-file`
  let response
  try {
    response = await fetch(endpoint, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        updates: [
          {
            file: normalizedPath,
            content,
          },
        ],
      }),
    })
  } catch (err) {
    throw createNetworkError('PATCH', endpoint, err)
  }

  if (!response.ok) {
    throw await createHttpError('PATCH', endpoint, response)
  }

  return response.json().catch(() => ({ message: 'Updated successfully' }))
}

/**
 * Normalize an SSE payload string or parsed JSON into a readable text string.
 */
function parseSseData(raw) {
  const trimmed = raw.trim()
  if (!trimmed || trimmed === '[DONE]') return null

  try {
    const parsed = JSON.parse(trimmed)
    if (typeof parsed === 'string') return parsed.trim() || null
    if (parsed && typeof parsed === 'object') {
      if (Object.keys(parsed).length === 0) return null
      const extracted =
        parsed.message ??
        parsed.content ??
        parsed.text ??
        parsed.data ??
        parsed.status
      if (extracted !== undefined && extracted !== null) {
        const text = String(extracted).trim()
        return text || null
      }
      return JSON.stringify(parsed)
    }
    return String(parsed).trim() || null
  } catch {
    return trimmed
  }
}

/**
 * Invoke the AI agent to edit the sandbox frontend via SSE streaming.
 * Proxied: POST /api/ai/agent/invoke -> http://localhost/api/ai/agent/invoke
 */
export async function invokeAgent({ message, projectId, onEvent, onDone, onError, signal }) {
  const endpoint = '/api/ai/agent/invoke'
  try {
    let response
    try {
      response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'text/event-stream',
        },
        body: JSON.stringify({
          message,
          projectId,
        }),
        signal,
      })
    } catch (err) {
      if (err?.name === 'AbortError') throw err
      throw createNetworkError('POST', endpoint, err)
    }

    if (!response.ok) {
      throw await createHttpError('POST', endpoint, response)
    }

    if (!response.body) {
      const fallbackText = await response.text()
      const parsed = parseSseData(fallbackText)
      if (parsed) {
        onEvent?.({
          text: parsed,
          timestamp: Date.now(),
        })
      }
      onDone?.()
      return
    }

    const reader = response.body.getReader()
    const decoder = new TextDecoder('utf-8')
    let buffer = ''

    const flushLine = (line) => {
      const cleaned = line.replace(/\r$/, '')
      if (!cleaned.trim()) return

      // Skip SSE comment / event / id meta lines unless data: is present
      if (cleaned.startsWith(':')) return
      if (cleaned.startsWith('event:') || cleaned.startsWith('id:') || cleaned.startsWith('retry:')) {
        return
      }

      const payload = cleaned.startsWith('data:') ? cleaned.slice(5) : cleaned
      const text = parseSseData(payload)
      if (!text) return

      onEvent?.({
        text,
        timestamp: Date.now(),
      })
    }

    while (true) {
      const { value, done } = await reader.read()
      if (done) break

      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() ?? ''

      for (const line of lines) {
        flushLine(line)
      }
    }

    if (buffer.trim()) {
      flushLine(buffer)
    }

    onDone?.()
  } catch (err) {
    if (err?.name === 'AbortError') {
      onDone?.()
      return
    }
    onError?.(err)
  }
}
