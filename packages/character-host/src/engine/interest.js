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
