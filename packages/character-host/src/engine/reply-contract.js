const ACTIONS = new Set(['reply', 'skip'])
const MAX_TEXT_LENGTH = 300

export function parseReplyDecision(raw) {
  if (typeof raw !== 'string') return { ok: false, reason: 'invalid-json' }

  let value
  try {
    value = JSON.parse(raw)
  } catch {
    return { ok: false, reason: 'invalid-json' }
  }

  if (!value || typeof value !== 'object' || Array.isArray(value) || !ACTIONS.has(value.action)) {
    return { ok: false, reason: 'invalid-action' }
  }

  if (value.action === 'reply') {
    if (typeof value.text !== 'string' || value.text.trim().length === 0 || value.text.length > MAX_TEXT_LENGTH) {
      return { ok: false, reason: 'invalid-text' }
    }
  } else if (typeof value.reason !== 'string' || value.reason.trim().length === 0) {
    return { ok: false, reason: 'missing-skip-reason' }
  }

  return { ok: true, value }
}

/** 顶楼评论草稿：发不发已经由心情门决定，这里只解析正文（JSON {"text":...} 或纯文本） */
export function parseCommentDraft(raw) {
  const text = String(raw ?? "").trim()
  if (text === "") return { ok: false, reason: "empty" }
  const start = text.indexOf("{")
  const end = text.lastIndexOf("}")
  if (start !== -1 && end > start) {
    try {
      const value = JSON.parse(text.slice(start, end + 1))
      if (value && typeof value === "object" && !Array.isArray(value)) {
        if (value.action === "skip") return { ok: false, reason: String(value.reason ?? "skip") }
        if (typeof value.text === "string" && value.text.trim() !== "") {
          const stripped = value.text.trim()
          if (stripped.length > MAX_TEXT_LENGTH) return { ok: false, reason: "invalid-text" }
          return { ok: true, text: stripped }
        }
      }
    } catch {}
  }
  const fence = /^```(?:json|text)?\s*([\s\S]*?)\s*```$/i.exec(text)
  const plain = (fence ? fence[1] : text).trim()
  if (plain === "") return { ok: false, reason: "empty" }
  if (plain.length > MAX_TEXT_LENGTH) return { ok: false, reason: "invalid-text" }
  return { ok: true, text: plain }
}
