// AGENT_FETCH_FIX: live site par /agent/<id>/... ko agent domain par bhejo
if (!['localhost', '127.0.0.1'].includes(window.location.hostname)) {
  const originalFetch = window.fetch.bind(window)
  window.fetch = (input, init) => {
    if (typeof input === 'string') {
      input = input.replace(/^\/agent\/([^/]+)/, 'https://$1.agent.codespace-studio.bbroot.com')
    }
    return originalFetch(input, init)
  }
}
export const isLocal = ['localhost', '127.0.0.1'].includes(window.location.hostname)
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
  return (isLocal ? `${sandboxId}.agent.localhost` : `${sandboxId}.agent.codespace-studio.bbroot.com`)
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

async function requestJson(method, endpoint, { body, credentials, headers = {} } = {}) {
  let response
  try {
    response = await fetch(endpoint, {
      method,
      credentials,
      headers: body !== undefined ? { 'Content-Type': 'application/json', ...headers } : headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch (err) {
    throw createNetworkError(method, endpoint, err)
  }

  if (!response.ok) {
    throw await createHttpError(method, endpoint, response)
  }

  return response.json()
}

/**
 * Retrieve all projects belonging to the authenticated user.
 * Proxied: GET /api/sandbox/project -> http://localhost/api/sandbox/project
 * Returns: Project[]
 */
export async function getProjects() {
  const endpoint = '/api/sandbox/project'
  const data = await requestJson('GET', endpoint, {
    credentials: 'include',
  })
  return Array.isArray(data?.projects) ? data.projects : []
}

/**
 * Create a new project for the authenticated user.
 * Proxied: POST /api/sandbox/project -> http://localhost/api/sandbox/project
 * Returns: { message, project }
 */
export async function createProject(title) {
  const trimmedTitle = typeof title === 'string' ? title.trim() : ''
  if (!trimmedTitle) {
    throw new Error('Project title is required')
  }

  const endpoint = '/api/sandbox/project'
  const data = await requestJson('POST', endpoint, {
    credentials: 'include',
    body: { title: trimmedTitle },
  })

  if (!data?.project?._id) {
    throw new Error(`POST ${endpoint} returned an invalid response without project._id`)
  }

  return data
}

/**
 * Create a new sandbox instance for a project.
 * Proxied: POST /api/sandbox/start -> http://localhost/api/sandbox/start
 * Returns: { message, sandboxId, previewUrl }
 */
export async function startSandbox(projectId) {
  if (!projectId) {
    throw new Error('projectId is required to start a sandbox')
  }

  const endpoint = '/api/sandbox/start'
  const data = await requestJson('POST', endpoint, {
    credentials: 'include',
    body: { projectId },
  })

  if (!data?.sandboxId || !data?.previewUrl) {
    throw new Error(
      `POST ${endpoint} returned missing sandboxId or previewUrl`,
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
        credentials: 'include',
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
