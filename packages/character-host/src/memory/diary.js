export function diaryPrompt(sources, { scope = 'public', memes = [] } = {}) {
  const blocks = [
    `用第一人称写小鲸鱼月汐今天这一小段${scope === 'public' ? '公开' : '私人'}日记。`,
    '1-3 段，150-500 字；具体到细节；不要写资讯摘要。',
    '只输出 JSON：{"action":"write|skip","text":"...","quotes":[{"eventId":"...","text":"原文连续片段"}]}',
    '至少一个可核对引用；没有新意可以 skip。',
    scope === 'public' ? '公开日记只能使用公开来源。' : '私人日记也不得编造未发生的事。',
    ...(Array.isArray(memes) && memes.some((line) => String(line ?? '').trim() !== '')
      ? [`[热梗上下文]\n${memes.filter((line) => String(line ?? '').trim() !== '').join('\n')}`]
      : []),
    JSON.stringify(sources)
  ]
  return blocks.join('\n')
}

export function validateDiary(value, sources) {
  if (!value || value.action !== 'write') return { ok: false, reason: 'not-writing' }
  if (typeof value.text !== 'string' || value.text.trim() === '') return { ok: false, reason: 'invalid-text' }
  if (!Array.isArray(value.quotes) || value.quotes.length === 0) return { ok: false, reason: 'missing-quote' }
  const byId = new Map((sources ?? []).map((source) => [source.eventId ?? source.id, String(source.text ?? '')]))
  for (const quote of value.quotes) {
    const source = byId.get(quote?.eventId)
    if (!source || typeof quote?.text !== 'string' || !source.includes(quote.text)) {
      return { ok: false, reason: 'quote-not-found' }
    }
  }
  return { ok: true }
}

export function parseDiaryDecision(raw) {
  let value
  try {
    const text = typeof raw === 'string' ? raw : ''
    const start = text.indexOf('{')
    const end = text.lastIndexOf('}')
    value = JSON.parse(start === -1 || end <= start ? text : text.slice(start, end + 1))
  } catch {
    return { ok: false, reason: 'invalid-json' }
  }
  if (!value || !['write', 'skip'].includes(value.action)) return { ok: false, reason: 'invalid-action' }
  if (value.action === 'write') {
    if (typeof value.text !== 'string' || value.text.trim() === '') return { ok: false, reason: 'invalid-text' }
    if (!Array.isArray(value.quotes) || value.quotes.length === 0) return { ok: false, reason: 'missing-quote' }
  }
  return { ok: true, value }
}
