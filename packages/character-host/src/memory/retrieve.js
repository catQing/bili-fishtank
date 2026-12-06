export async function retrieveMemories({ query, vectorStore, embed, rerankFn, filters = {}, limit = 5 } = {}) {
  const [vector] = await embed([query])
  const vectorRows = await vectorStore.search(vector, { ...filters, limit: 30 })
  if (vectorRows.length === 0) return []
  const candidates = vectorRows.map((row) => ({ id: row.id, text: row.text, row }))
  if (!rerankFn) return candidates.slice(0, limit)

  const ranked = await rerankFn(query, candidates.map((item) => item.text), { topN: Math.min(8, candidates.length) })
  const byText = new Map(candidates.map((item) => [item.text, item]))
  const seen = new Set()
  const out = []
  for (const item of ranked) {
    const candidate = byText.get(item.document)
    if (!candidate || seen.has(candidate.id)) continue
    seen.add(candidate.id)
    out.push(candidate)
    if (out.length >= limit) break
  }
  return out
}
