import { validateMemory } from './notes.js'

export function extractPrompt(events) {
  return [
    '从这些真实事件中提取值得长期记住的记忆。允许跳过。',
    '只输出 JSON：{"candidates":[{"text":"...","type":"fact|episodic|pattern|preference|commitment|boundary","importance":0.0,"sourceEventIds":["..."],"quotes":[{"eventId":"...","text":"原文连续片段"}]}]}',
    '每条给一个 importance（0-1，越值得长期记住越高，普通寒暄 0.2-0.4）：',
    '每条候选必须覆盖 sourceEventIds 的每一条，引用必须逐字出现在原文中。',
    '没有明确依据就返回 {"candidates":[]}。',
    JSON.stringify(events)
  ].join('\n')
}

function jsonSlice(text) {
  const start = text.indexOf('{')
  const end = text.lastIndexOf('}')
  return start === -1 || end <= start ? text : text.slice(start, end + 1)
}

export function parseMemoryCandidates(raw, sourceEvents) {
  let value
  try {
    value = JSON.parse(jsonSlice(typeof raw === 'string' ? raw : ''))
  } catch {
    return { ok: false, reason: 'invalid-json', candidates: [] }
  }
  if (!value || !Array.isArray(value.candidates)) return { ok: false, reason: 'invalid-shape', candidates: [] }
  const candidates = []
  for (const candidate of value.candidates) {
    const valid = validateMemory(candidate, sourceEvents)
    if (valid.ok) candidates.push(candidate)
  }
  return { ok: true, candidates }
}
