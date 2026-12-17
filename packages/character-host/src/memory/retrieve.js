export async function retrieveMemories({ query, vectorStore, embed, rerankFn, filters = {}, limit = 5 } = {}) {
  const [vector] = await embed([query])
  const vectorRows = await vectorStore.search(vector, { ...filters, limit: 30 })
  if (vectorRows.length === 0) return []
  const weight = (row) => 0.7 + 0.3 * Math.max(0, Math.min(1, Number(row?.importance ?? 0.5)))
  const candidates = vectorRows.map((row) => ({ id: row.id, text: row.text, row }))
  if (!rerankFn) {
    // 没 rerank 时按向量相似度 × importance 排序
    return candidates
      .map((item) => ({ item, score: (1 - Number(item.row._distance ?? 0)) * weight(item.row) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map((x) => x.item)
  }

  const ranked = await rerankFn(query, candidates.map((item) => item.text), { topN: Math.min(8, candidates.length) })
  const byText = new Map(candidates.map((item) => [item.text, item]))
  const scored = []
  ranked.forEach((item, index) => {
    const candidate = byText.get(item.document)
    if (!candidate) return
    const relevance = Number(item.relevance_score ?? (ranked.length - index))
    scored.push({ candidate, score: relevance * weight(candidate.row) })
  })
  scored.sort((a, b) => b.score - a.score)
  const seen = new Set()
  const out = []
  for (const { candidate } of scored) {
    if (seen.has(candidate.id)) continue
    seen.add(candidate.id)
    out.push(candidate)
    if (out.length >= limit) break
  }
  return out
}
