import fs from 'node:fs'
import path from 'node:path'
import { appendJsonl, readJsonl } from './json-store.js'

export function createInbox(dir) {
  const file = path.join(dir, 'inbox.jsonl')
  let seen = null
  let cache = null // { size, mtimeMs, events }
  const keyOf = (event) => event.dedupeKey ?? event.eventId

  // 2026-12-17：inbox 只追加；增量读新增行，避免每次 poll 重新解析整个 3MB JSONL
  function loadEvents() {
    let stat
    try {
      stat = fs.statSync(file)
    } catch {
      return []
    }
    if (cache && cache.size === stat.size && cache.mtimeMs === stat.mtimeMs) return cache.events
    if (cache && stat.size > cache.size) {
      try {
        const fd = fs.openSync(file, 'r')
        const length = stat.size - cache.size
        const buffer = Buffer.alloc(length)
        fs.readSync(fd, buffer, 0, length, cache.size)
        fs.closeSync(fd)
        const events = cache.events.slice()
        for (const line of buffer.toString('utf8').split('\n')) {
          if (line.trim() === '') continue
          try { events.push(JSON.parse(line)) } catch {}
        }
        const trimmed = events.length > 4000 ? events.slice(-4000) : events
        cache = { size: stat.size, mtimeMs: stat.mtimeMs, events: trimmed }
        return trimmed
      } catch {}
    }
    const events = readJsonl(file)
    cache = { size: stat.size, mtimeMs: stat.mtimeMs, events }
    return events
  }

  const loadSeen = () => {
    if (seen) return seen
    seen = new Set(loadEvents().map(keyOf))
    return seen
  }

  return {
    async append(event) {
      const ids = loadSeen()
      const key = keyOf(event)
      if (ids.has(key)) return false
      appendJsonl(file, event)
      ids.add(key)
      return true
    },
    async count() {
      return loadSeen().size
    },
    async pending() {
      return loadEvents().slice(-2000)
    }
  }
}
