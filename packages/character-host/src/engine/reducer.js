import { initialLifeState, initialUserProfile } from '../store/state.js'

export { initialLifeState }

// 2026-12-17：原先 structuredClone(state) 会把 4075 个用户档案整份深拷贝；
// 改成只克隆 life 和目标 uid 的 profile（其余保持引用，不原地修改）。
export function reduce(state, event) {
  const life = state.life ?? {}
  const users = state.users ?? {}
  const seen = new Set(life.processedEvents ?? [])
  if (seen.has(event.eventId)) return { state, effects: [] }
  seen.add(event.eventId)

  const nextLife = { ...life, processedEvents: [...seen].slice(-5000) }
  const nextUsers = { ...users }
  const uid = event.actor?.uid
  if (uid) {
    const previous = nextUsers[uid] ?? initialUserProfile(uid)
    nextUsers[uid] = {
      ...previous,
      interactions: (previous.interactions ?? 0) + 1,
      lastSeen: event.occurredAt
    }
  }

  const effects = []
  if (event.type === 'comment.received' || event.type === 'dm.received') {
    effects.push({
      type: 'ClassifyAndReply',
      payload: { eventId: event.eventId, uid, text: event.payload?.text ?? '' }
    })
  }
  return { state: { ...state, life: nextLife, users: nextUsers }, effects }
}
