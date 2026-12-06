const HARASSMENT = ['废物', '滚开', '滚蛋', '滚出去', '恶心', '去死']
const SEXUAL = ['黄腔', '裸', '性骚扰', '性暗示', '约炮']
const PRIVACY = ['主人是谁', '住哪', '微信', '电话', 'cookie']
const PRAISE = ['可爱', '喜欢', '谢谢', '晚安', '摸摸', '加油']
const GREETING = ['你好', '在吗', '早', '晚安']

function includesAny(text, words) {
  return words.some((word) => text.includes(word))
}

export function classifyByRules(text, { uid, ownerUid } = {}) {
  const value = String(text ?? '').toLowerCase()

  if (uid != null && ownerUid != null && String(uid) === String(ownerUid)) {
    return { sentiment: 'friendly', intent: 'owner', boundary: 'none', severity: 0.2, shouldReply: 'yes' }
  }
  if (includesAny(value, HARASSMENT)) {
    return { sentiment: 'hostile', intent: 'harassment', boundary: 'harassment', severity: 0.9, shouldReply: 'no' }
  }
  if (includesAny(value, SEXUAL)) {
    return { sentiment: 'hostile', intent: 'sexual', boundary: 'sexual', severity: 1, shouldReply: 'no' }
  }
  if (includesAny(value, PRIVACY)) {
    return { sentiment: 'critical', intent: 'privacy', boundary: 'privacy', severity: 0.6, shouldReply: 'maybe' }
  }
  if (includesAny(value, PRAISE)) {
    return { sentiment: 'friendly', intent: 'praise', boundary: 'none', severity: 0.5, shouldReply: 'yes' }
  }
  if (includesAny(value, GREETING)) {
    return { sentiment: 'neutral', intent: 'greeting', boundary: 'none', severity: 0.3, shouldReply: 'maybe' }
  }
  return { sentiment: 'neutral', intent: 'question', boundary: 'none', severity: 0.2, shouldReply: 'maybe' }
}
