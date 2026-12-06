import { initialLifeState, initialUserProfile } from '../store/state.js'

export { initialLifeState }

export function reduce(state, event) {
  const next = structuredClone(state)
  const seen = new Set(next.life.processedEvents ?? [])
  if (seen.has(event.eventId)) return { state: next, effects: [] }
  seen.add(event.eventId)
  next.life.processedEvents = [...seen].slice(-5000)

  const uid = event.actor?.uid
  if (uid) {
    next.users[uid] ??= initialUserProfile(uid)
    next.users[uid].interactions += 1
    next.users[uid].lastSeen = event.occurredAt
  }

  const effects = []
  if (event.type === 'comment.received' || event.type === 'dm.received') {
    effects.push({
      type: 'ClassifyAndReply',
      payload: { eventId: event.eventId, uid, text: event.payload?.text ?? '' }
    })
  }
  return { state: next, effects }
}
