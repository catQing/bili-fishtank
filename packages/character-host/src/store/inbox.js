import { appendJsonl, readJsonl } from './json-store.js'
import path from 'node:path'

export function createInbox(dir) {
  const file = path.join(dir, 'inbox.jsonl')
  let seen = null
  const loadSeen = () => {
    if (seen) return seen
    seen = new Set(readJsonl(file).map((event) => event.eventId))
    return seen
  }
  return {
    async append(event) {
      const ids = loadSeen()
      if (ids.has(event.eventId)) return false
      appendJsonl(file, event)
      ids.add(event.eventId)
      return true
    },
    async count() {
      return loadSeen().size
    },
    async pending() {
      return readJsonl(file)
    }
  }
}
