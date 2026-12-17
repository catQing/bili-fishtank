import crypto from 'node:crypto'

const TYPES = new Set(['fact', 'episodic', 'pattern', 'preference', 'commitment', 'boundary'])

function contentHash(memory) {
  return crypto.createHash('sha256')
    .update(`${memory.uid}\u0000${memory.text}`)
    .digest('hex')
    .slice(0, 24)
}

export function validateMemory(candidate, sourceEvents) {
  if (!candidate || typeof candidate !== 'object') return { ok: false, reason: 'missing-fields' }
  if (typeof candidate.text !== 'string' || candidate.text.trim() === '') return { ok: false, reason: 'missing-text' }
  if (!Array.isArray(candidate.sourceEventIds) || candidate.sourceEventIds.length === 0) {
    return { ok: false, reason: 'missing-source' }
  }
  if (!Array.isArray(candidate.quotes) || candidate.quotes.length === 0) {
    return { ok: false, reason: 'missing-quote' }
  }
  if (candidate.type !== undefined && !TYPES.has(candidate.type)) return { ok: false, reason: 'bad-type' }

  const byId = new Map((sourceEvents ?? []).map((event) => [event.id ?? event.eventId, event]))
  for (const id of candidate.sourceEventIds) {
    if (!byId.has(id)) return { ok: false, reason: 'missing-source' }
  }
  for (const quote of candidate.quotes) {
    const source = byId.get(quote?.eventId)
    if (!source || typeof quote?.text !== 'string' || quote.text.trim() === '') {
      return { ok: false, reason: 'quote-not-found' }
    }
    const original = String(source.text ?? source.payload?.text ?? '')
    if (!original.includes(quote.text)) return { ok: false, reason: 'quote-not-found' }
  }
  return { ok: true }
}

export function makeMemory(candidate, { subject = 'user', uid = '', now = Date.now() } = {}) {
  const memory = {
    id: `mem_${crypto.randomUUID()}`,
    subject,
    uid,
    type: candidate.type ?? 'episodic',
    text: candidate.text,
    sourceEventIds: candidate.sourceEventIds,
    quotes: candidate.quotes,
    scope: candidate.scope ?? { scenes: ['private-reply'], visibility: 'private' },
    epistemic: candidate.epistemic ?? 'observed',
    confidence: candidate.confidence ?? 0.7,
    importance: Number.isFinite(Number(candidate.importance)) ? Math.max(0, Math.min(1, Number(candidate.importance))) : 0.5,
    source: String(candidate.source ?? 'chat'),
    createdAt: new Date(now).toISOString(),
    lastRecalledAt: null,
    expiresAt: null,
    status: 'active',
    version: 1,
    baseId: null,
    forgetStage: 0,
    embeddingStatus: 'pending'
  }
  memory.contentHash = contentHash(memory)
  return memory
}

export function recallMemories(memories, { uid = '', text = '', limit = 5, now = Date.now() } = {}) {
  const terms = String(text).toLowerCase().split(/[\s,，。！？!?、]+/).filter((term) => term.length >= 2)
  return (memories ?? [])
    .filter((memory) => memory.status === 'active')
    .filter((memory) => !memory.expiresAt || Date.parse(memory.expiresAt) > now)
    .filter((memory) => uid === '' || memory.uid === '' || String(memory.uid) === String(uid))
    .map((memory) => {
      const value = String(memory.text).toLowerCase()
      const hits = terms.filter((term) => value.includes(term)).length
      return { memory, score: hits + (memory.importance ?? 0.5) * 0.1 }
    })
    .sort((a, b) => b.score - a.score || String(b.memory.createdAt).localeCompare(String(a.memory.createdAt)))
    .slice(0, limit)
    .map((item) => item.memory)
}

export { contentHash }
