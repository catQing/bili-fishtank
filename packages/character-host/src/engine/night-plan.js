const SEGMENTS = [
  { start: 20, end: 22, weight: 0.25 },
  { start: 22, end: 24, weight: 0.35 },
  { start: 0, end: 2, weight: 0.25 },
  { start: 2, end: 4, weight: 0.15 }
]

const SHANGHAI_CLOCK = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Shanghai',
  hourCycle: 'h23',
  hour: '2-digit',
  minute: '2-digit'
})

function shanghaiMinutes(date) {
  const parts = SHANGHAI_CLOCK.formatToParts(date)
  const hour = Number(parts.find((part) => part.type === 'hour')?.value)
  const minute = Number(parts.find((part) => part.type === 'minute')?.value)
  return hour * 60 + minute
}

export function isQuietHours(now = Date.now()) {
  const minutes = shanghaiMinutes(new Date(now))
  return minutes >= 4 * 60 && minutes < 12 * 60
}

function segmentFor(minutes) {
  return SEGMENTS.find((segment) => {
    const start = segment.start * 60
    const end = segment.end * 60
    return start < end
      ? minutes >= start && minutes < end
      : minutes >= start || minutes < end
  }) ?? null
}

function windowLabel(segment) {
  return `${String(segment.start).padStart(2, '0')}:00-${String(segment.end % 24).padStart(2, '0')}:00`
}

export function planWake({ now = Date.now(), random = Math.random, mood = {}, skipChance = 0.4 } = {}) {
  const date = new Date(now)
  const minutes = shanghaiMinutes(date)
  const inNight = minutes >= 20 * 60 || minutes < 4 * 60
  if (!inNight) return { action: 'done', reason: 'outside-night-window' }
  if (random() < skipChance) return { action: 'skip', reason: 'probability-skip' }

  const segment = segmentFor(minutes) ?? SEGMENTS[0]
  const endMinutes = segment.end * 60
  const remaining = Math.max(1, endMinutes - minutes)
  const offset = Math.min(remaining - 1, Math.floor(random() * remaining))
  const atMs = date.getTime() + offset * 60000
  const energyBonus = (mood.energy ?? 0.5) * 0.1

  return {
    action: 'wake',
    atMs,
    window: windowLabel(segment),
    weight: Math.max(0.05, segment.weight + energyBonus)
  }
}
