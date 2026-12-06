const POSITIVE = { praise: 2, greeting: 1, question: 1, owner: 1 }
const NEGATIVE = { harassment: 10, sexual: 15, privacy: 3, criticism: 2 }
const SEVEN_DAYS = 7 * 24 * 60 * 60 * 1000

function tierFor(affinity) {
  if (affinity < 40) return 'cold'
  if (affinity < 65) return 'neutral'
  if (affinity < 80) return 'friendly'
  return 'close'
}

export function applyAffinity(profile, classification, now = Date.now()) {
  const intent = classification?.intent
  const delta = POSITIVE[intent] ?? -(NEGATIVE[intent] ?? 0)
  const affinity = Math.max(0, Math.min(100, profile.affinity + delta))
  const next = { ...profile, affinity, tier: tierFor(affinity) }

  if (intent === 'harassment' || intent === 'sexual') {
    next.strikes = (profile.strikes ?? 0) + 1
    if (next.strikes >= 3) next.ignoreUntil = now + SEVEN_DAYS
  }

  return next
}
