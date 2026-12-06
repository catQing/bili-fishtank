export function scoreVideo(video, interests = [], { random = Math.random } = {}) {
  const text = [
    video?.title,
    video?.desc,
    video?.category,
    video?.owner?.name
  ].filter(Boolean).join(' ').toLowerCase()
  const hits = (interests ?? []).filter((term) => {
    const value = String(term).trim().toLowerCase()
    return value !== '' && text.includes(value)
  }).length
  return hits * 3 + random()
}

export function parseInterests(raw, { min = 5, max = 12 } = {}) {
  let value
  try {
    const text = typeof raw === 'string' ? raw : ''
    const start = text.indexOf('{')
    const end = text.lastIndexOf('}')
    value = JSON.parse(start === -1 || end <= start ? text : text.slice(start, end + 1))
  } catch {
    return { ok: false, reason: 'invalid-json' }
  }
  if (!value || !Array.isArray(value.interests)) return { ok: false, reason: 'invalid-shape' }
  const interests = [...new Set(value.interests.map((item) => String(item).trim()).filter(Boolean))]
  if (interests.length < min || interests.length > max) return { ok: false, reason: 'invalid-count' }
  if (interests.some((item) => item.length > 30)) return { ok: false, reason: 'invalid-length' }
  return { ok: true, interests }
}

export function pickVideo(videos, { interests = [], history = [], random = Math.random } = {}) {
  if (!Array.isArray(videos) || videos.length === 0) return null
  const seen = new Set(history ?? [])
  const fresh = videos.filter((video) => video?.bvid && !seen.has(video.bvid))
  const pool = fresh.length > 0 ? fresh : videos.filter((video) => video?.bvid)
  if (pool.length === 0) return null
  return pool
    .map((video) => ({ video, score: scoreVideo(video, interests, { random }) }))
    .sort((a, b) => b.score - a.score)[0].video
}
