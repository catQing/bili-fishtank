const DAY = 86400000

function ageDays(memory, now) {
  const created = Date.parse(memory.createdAt)
  return Number.isFinite(created) ? Math.max(0, (now - created) / DAY) : 0
}

export function planForget(memories, { now = Date.now(), staleDays = 90, archiveDays = 180, maxActive = 2000 } = {}) {
  const active = (memories ?? []).filter((memory) => memory.status === 'active')
  const actions = []

  for (const memory of active) {
    const age = ageDays(memory, now)
    const importance = Number(memory.importance ?? 0.5)
    if (memory.confidence !== undefined && memory.confidence < 0.4 && age > 30) {
      actions.push({ id: memory.id, stage: 1, reason: 'low-confidence' })
    } else if (age > staleDays && importance < 0.4) {
      actions.push({ id: memory.id, stage: 1, reason: 'stale-low-importance' })
    } else if (age > archiveDays && importance < 0.6) {
      actions.push({ id: memory.id, stage: 2, reason: 'old-medium-importance' })
    }
  }

  if (active.length > maxActive) {
    const keep = new Set(active
      .slice()
      .sort((a, b) => (b.importance ?? 0.5) - (a.importance ?? 0.5) || String(b.createdAt).localeCompare(String(a.createdAt)))
      .slice(0, maxActive)
      .map((memory) => memory.id))
    for (const memory of active) {
      if (!keep.has(memory.id) && !actions.some((action) => action.id === memory.id)) {
        actions.push({ id: memory.id, stage: 2, reason: 'over-capacity' })
      }
    }
  }

  return actions
}

export function applyForget(memories, actions, now = Date.now()) {
  const byId = new Map(actions.map((action) => [action.id, action]))
  return (memories ?? []).map((memory) => {
    const action = byId.get(memory.id)
    if (!action) return memory
    return {
      ...memory,
      forgetStage: Math.max(memory.forgetStage ?? 0, action.stage),
      status: action.stage >= 2 ? 'archived' : memory.status,
      forgottenAt: action.stage >= 2 ? new Date(now).toISOString() : memory.forgottenAt ?? null
    }
  })
}
