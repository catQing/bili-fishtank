const EMBED_URL = 'https://api.siliconflow.cn/v1/embeddings'
const RERANK_URL = 'https://api.siliconflow.cn/v1/rerank'

async function readJson(response, label) {
  if (!response.ok) throw new Error(`${label} failed: ${response.status}`)
  try {
    return await response.json()
  } catch {
    throw new Error(`${label} returned non-JSON`)
  }
}

export async function embedTexts(texts, { apiKey, model = 'BAAI/bge-m3', fetchImpl = fetch } = {}) {
  if (!apiKey) throw new Error('SILICONFLOW_API_KEY is required')
  if (!Array.isArray(texts) || texts.length === 0) throw new Error('texts must be a non-empty array')
  const response = await fetchImpl(EMBED_URL, {
    method: 'POST',
    headers: { authorization: `Bearer ${apiKey}`, 'content-type': 'application/json' },
    body: JSON.stringify({ model, input: texts, encoding_format: 'float' })
  })
  const payload = await readJson(response, 'embedding')
  if (!Array.isArray(payload.data) || payload.data.length !== texts.length) {
    throw new Error('embedding returned an unexpected number of vectors')
  }
  return payload.data.map((row) => {
    if (!Array.isArray(row?.embedding) || row.embedding.length === 0) throw new Error('embedding vector is empty')
    return row.embedding
  })
}

export async function rerank(query, documents, { apiKey, model = 'BAAI/bge-reranker-v2-m3', topN = 8, fetchImpl = fetch } = {}) {
  if (!apiKey) throw new Error('SILICONFLOW_API_KEY is required')
  if (!Array.isArray(documents) || documents.length === 0) return []
  const response = await fetchImpl(RERANK_URL, {
    method: 'POST',
    headers: { authorization: `Bearer ${apiKey}`, 'content-type': 'application/json' },
    body: JSON.stringify({ model, query, documents, top_n: topN, return_documents: true })
  })
  const payload = await readJson(response, 'rerank')
  return Array.isArray(payload.results) ? payload.results : []
}
