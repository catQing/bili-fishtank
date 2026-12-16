/**
 * 梗知识库的向量检索（RAG）——2026-12-16 加。
 *
 * 用 SiliconFlow 的 embedding（bge-m3）把「查梗的整句话」向量化，
 * 再和各条梗的 embedding 做余弦相似度。用来补上字面匹配的短板：
 * 谐音/近义/变体（比如「傻鱼」↔「啥鱼」）字面匹配不上，语义能。
 */

export function createMemeVectorSource({
  store,
  embed = null,
  minSimilarity = 0.55,
  limit = 5
} = {}) {
  if (!store || typeof store.searchByVector !== 'function' || typeof embed !== 'function') return null
  return async function vectorSearch(text) {
    const query = String(text ?? '').trim()
    if (query === '') return []
    let vector
    try {
      const [first] = await embed([query])
      vector = first
    } catch {
      return []
    }
    if (!Array.isArray(vector) || vector.length === 0) return []
    let rows
    try {
      rows = store.searchByVector(vector, { limit, minSimilarity })
    } catch {
      return []
    }
    return (rows ?? []).map((row) => ({ ...row, matchKind: 'vector' }))
  }
}
