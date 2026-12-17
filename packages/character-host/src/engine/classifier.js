const HARASSMENT = ['废物', '滚开', '滚蛋', '滚出去', '恶心', '去死']
const SEXUAL = ['黄腔', '裸', '性骚扰', '性暗示', '约炮']
const PRIVACY = ['主人是谁', '住哪', '微信', '电话', 'cookie']
const PRAISE = ['可爱', '喜欢', '谢谢', '晚安', '摸摸', '加油']
const GREETING = ['你好', '在吗', '早', '晚安']
const TEASE = ['笨', '丑', '胖', '傻', '闭嘴', '烦', '菜', '讨厌', '差劲', '难吃', '难看', '呆']

function includesAny(text, words) {
  return words.some((word) => text.includes(word))
}

export function classifyByRules(text, { uid, ownerUid } = {}) {
  const value = String(text ?? '').toLowerCase()
  // 2026-12-18：主人私信不再一律 friendly —— 按内容判情绪（被夸会开心、被嫌弃会低落），只标记 intent=owner
  const isOwner = uid != null && ownerUid != null && String(uid) === String(ownerUid)
  const wrap = (result) => (isOwner ? { ...result, intent: 'owner', shouldReply: 'yes' } : result)

  if (includesAny(value, HARASSMENT)) {
    return wrap({ sentiment: 'hostile', intent: 'harassment', boundary: 'harassment', severity: 0.9, shouldReply: 'no' })
  }
  if (includesAny(value, SEXUAL)) {
    return wrap({ sentiment: 'hostile', intent: 'sexual', boundary: 'sexual', severity: 1, shouldReply: 'no' })
  }
  if (includesAny(value, PRIVACY)) {
    return wrap({ sentiment: 'critical', intent: 'privacy', boundary: 'privacy', severity: 0.6, shouldReply: 'maybe' })
  }
  if (includesAny(value, PRAISE)) {
    return wrap({ sentiment: 'friendly', intent: 'praise', boundary: 'none', severity: 0.5, shouldReply: 'yes' })
  }
  if (includesAny(value, TEASE)) {
    return wrap({ sentiment: 'critical', intent: 'tease', boundary: 'none', severity: 0.4, shouldReply: 'yes' })
  }
  if (includesAny(value, GREETING)) {
    return wrap({ sentiment: 'neutral', intent: 'greeting', boundary: 'none', severity: 0.3, shouldReply: 'maybe' })
  }
  return wrap({ sentiment: 'neutral', intent: 'question', boundary: 'none', severity: 0.2, shouldReply: 'maybe' })
}
