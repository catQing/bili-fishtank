const ACTIONS = new Set(['reply', 'skip'])
const MAX_TEXT_LENGTH = 300

export function parseReplyDecision(raw) {
  if (typeof raw !== 'string') return { ok: false, reason: 'invalid-json' }

  let value
  try {
    value = JSON.parse(raw)
  } catch {
    return { ok: false, reason: 'invalid-json' }
  }

  if (!value || typeof value !== 'object' || Array.isArray(value) || !ACTIONS.has(value.action)) {
    return { ok: false, reason: 'invalid-action' }
  }

  if (value.action === 'reply') {
    if (typeof value.text !== 'string' || value.text.trim().length === 0 || value.text.length > MAX_TEXT_LENGTH) {
      return { ok: false, reason: 'invalid-text' }
    }
  } else if (typeof value.reason !== 'string' || value.reason.trim().length === 0) {
    return { ok: false, reason: 'missing-skip-reason' }
  }

  return { ok: true, value }
}
