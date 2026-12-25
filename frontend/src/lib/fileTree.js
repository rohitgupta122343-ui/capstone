/**
 * Convert a flat list of relative file paths into a sorted hierarchical tree.
 * Directories appear before files, both sorted alphabetically.
 */
export function buildFileTree(paths = []) {
  const root = []

  for (const rawPath of paths) {
    const cleanPath = rawPath.replace(/^\/+/, '').trim()
    if (!cleanPath) continue

    const parts = cleanPath.split('/')
    let currentLevel = root

    for (let i = 0; i < parts.length; i += 1) {
      const name = parts[i]
      const isFile = i === parts.length - 1
      const currentPath = parts.slice(0, i + 1).join('/')

      let existing = currentLevel.find(
        (node) => node.name === name && node.type === (isFile ? 'file' : 'folder'),
      )

      if (!existing) {
        existing = {
          name,
          path: currentPath,
          type: isFile ? 'file' : 'folder',
          ...(isFile ? {} : { children: [] }),
        }
        currentLevel.push(existing)
      }

      if (!isFile) {
        currentLevel = existing.children
      }
    }
  }

  const sortNodes = (nodes) => {
    nodes.sort((a, b) => {
      if (a.type !== b.type) {
        return a.type === 'folder' ? -1 : 1
      }
      return a.name.localeCompare(b.name)
    })
    for (const node of nodes) {
      if (node.children) sortNodes(node.children)
    }
    return nodes
  }

  return sortNodes(root)
}

export function getFileAccentColor(fileName = '') {
  const lower = fileName.toLowerCase()
  if (lower.endsWith('.jsx') || lower.endsWith('.tsx')) return 'text-sky-400'
  if (lower.endsWith('.js') || lower.endsWith('.ts') || lower.endsWith('.mjs')) return 'text-amber-300'
  if (lower.endsWith('.css') || lower.endsWith('.scss')) return 'text-indigo-400'
  if (lower.endsWith('.html')) return 'text-orange-400'
  if (lower.endsWith('.json')) return 'text-emerald-400'
  if (lower.endsWith('.md')) return 'text-zinc-300'
  if (lower.endsWith('.svg') || lower.endsWith('.png') || lower.endsWith('.jpg')) return 'text-pink-400'
  return 'text-zinc-400'
}
