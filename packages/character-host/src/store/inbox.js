import { appendJsonl, readJsonl } from './json-store.js'
import path from 'node:path'

export function createInbox(dir) {
  const file = path.join(dir, 'inbox.jsonl')
  let seen = null
  const keyOf = (event) => event.dedupeKey ?? event.eventId
  const loadSeen = () => {
    if (seen) return seen
    seen = new Set(readJsonl(file).map(keyOf))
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
      return readJsonl(file).slice(-2000)
    }
  }
}
