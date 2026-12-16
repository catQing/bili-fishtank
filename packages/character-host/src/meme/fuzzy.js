/**
 * 近音/错字容错（2026-12-16 加）——
 * 字面差一个字的窗口也算命中，比如「傻鱼」↔「啥鱼」。
 * 纯本地字符串比较（Levenshtein ≤ 1），不引入拼音库。
 */

function levenshtein(a, b, maxDistance = 1) {
  const m = a.length
  const n = b.length
  if (Math.abs(m - n) > maxDistance) return maxDistance + 1
  let prev = Array.from({ length: n + 1 }, (_, i) => i)
  for (let i = 1; i <= m; i += 1) {
    const cur = [i]
    let rowMin = i
    for (let j = 1; j <= n; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      const value = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost)
      cur.push(value)
      if (value < rowMin) rowMin = value
    }
    if (rowMin > maxDistance) return maxDistance + 1
    prev = cur
  }
  return prev[n]
}

export function fuzzyMemeMatches(text, terms, { maxDistance = 1 } = {}) {
  const value = String(text ?? '')
  if (value === '') return []
  const runs = value.match(/\p{Script=Han}{2,}/gu) ?? []
  if (runs.length === 0) return []
  const out = []
  const seen = new Set()
  for (const term of terms ?? []) {
    const word = String(term ?? '').trim()
    if (word.length < 2 || seen.has(word)) continue
    if (!/^\p{Script=Han}+$/u.test(word)) continue
    seen.add(word)
    for (const run of runs) {
      if (run.length < word.length) continue
      if (run.includes(word)) continue // 整词已经出现，交给字面匹配
      let hit = null
      for (let i = 0; i + word.length <= run.length; i += 1) {
        const window = run.slice(i, i + word.length)
        if (levenshtein(window, word, maxDistance) <= maxDistance) { hit = window; break }
      }
      if (hit) { out.push({ term: word, matched: hit }); break }
    }
  }
  return out
}

export { levenshtein }
