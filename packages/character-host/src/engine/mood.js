const clamp = (value, min, max) => Math.min(max, Math.max(min, value))
const DIMENSIONS = ['valence', 'energy', 'social', 'attachment', 'irritation', 'boredom', 'hunger']
const NOISE = {
  valence: 0.02,
  energy: 0.01,
  social: 0.015,
  attachment: 0.015,
  irritation: 0.01,
  boredom: 0.02,
  hunger: 0.015
}

function boundsFor(key) {
  return key === 'valence' ? [-1, 1] : [0, 1]
}

export function driftMood(mood, { baseline, now = Date.now(), random = Math.random } = {}) {
  void now
  const base = baseline ?? mood
  const next = { ...mood }

  for (const key of DIMENSIONS) {
    const [min, max] = boundsFor(key)
    const pull = ((base[key] ?? mood[key]) - mood[key]) * 0.03
    const noise = (random() - 0.5) * 2 * NOISE[key]
    next[key] = clamp(mood[key] + pull + noise, min, max)
  }

  if (random() < 0.05) {
    const key = DIMENSIONS[Math.floor(random() * DIMENSIONS.length)]
    const [min, max] = boundsFor(key)
    next[key] = clamp(next[key] + (random() < 0.5 ? -0.1 : 0.1), min, max)
  }

  return next
}

const IMPACTS = {
  friendly: { valence: 0.03, social: 0.03, irritation: -0.01 },
  neutral: {},
  critical: { valence: -0.02, irritation: 0.02 },
  hostile: { valence: -0.06, irritation: 0.06, social: -0.02 }
}

export function applyMoodImpact(mood, classification) {
  const impact = IMPACTS[classification?.sentiment] ?? {}
  // 主人的话情绪影响加倍（被夸更开心、被嫌弃更低落）
  const scale = classification?.intent === 'owner' ? 2 : 1
  const next = { ...mood }
  for (const [key, delta] of Object.entries(impact)) {
    const [min, max] = boundsFor(key)
    next[key] = clamp((mood[key] ?? 0) + delta * scale, min, max)
  }
  return next
}
