const HAN_RUN = /\p{Script=Han}{2,}/gu
const ASCII_WORD = /[A-Za-z][A-Za-z0-9_'-]{1,30}/g

function tokensOf(text) {
  const value = String(text ?? '')
  const tokens = new Set()
  for (const match of value.matchAll(ASCII_WORD)) tokens.add(match[0].toLowerCase())
  for (const match of value.matchAll(HAN_RUN)) {
    const run = match[0]
    if (run.length <= 8) tokens.add(run)
    for (let size = 2; size <= Math.min(4, run.length); size += 1) {
      for (let i = 0; i + size <= run.length; i += 1) tokens.add(run.slice(i, i + size))
    }
  }
  return [...tokens]
}

export function statisticalCandidates(comments, { minFrequency = 2, minUsers = 2 } = {}) {
  const freq = new Map()
  const users = new Map()
  for (const comment of comments) {
    const uid = String(comment.uid ?? '')
    for (const term of tokensOf(comment.text)) {
      freq.set(term, (freq.get(term) ?? 0) + 1)
      if (!users.has(term)) users.set(term, new Set())
      if (uid) users.get(term).add(uid)
    }
  }
  return [...freq.entries()]
    .filter(([term, count]) => count >= minFrequency && (users.get(term)?.size ?? 0) >= minUsers)
    .map(([term, count]) => ({ term, frequency: count, userDiversity: users.get(term).size }))
    .sort((a, b) => b.frequency - a.frequency || b.term.length - a.term.length)
}

/** 候选是已知梗/别名的子串或包含关系时，当碎片过滤掉（比如「妮卡」是「达妮卡」的碎片） */
export function isFragmentOfKnown(term, knownTerms) {
  const key = String(term ?? "").trim().toLowerCase()
  if (key.length < 2) return false
  for (const item of knownTerms ?? []) {
    const other = String(item ?? "").trim().toLowerCase()
    if (other.length < 2 || other === key) continue
    if (other.includes(key) || key.includes(other)) return true
  }
  return false
}
