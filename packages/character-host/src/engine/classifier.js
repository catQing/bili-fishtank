const HARASSMENT = ['废物', '滚开', '滚蛋', '滚出去', '恶心', '去死']
const SEXUAL = ['黄腔', '裸', '性骚扰', '性暗示', '约炮']
const PRIVACY = ['主人是谁', '住哪', '微信', '电话', 'cookie']
const PRAISE = ['可爱', '喜欢', '谢谢', '晚安', '摸摸', '加油']
const GREETING = ['你好', '在吗', '早', '晚安']
// 2026-12-18：区分「开玩笑的调侃」和「真的在说不好」——单字（呆/笨/胖/菜）太容易误伤
const PLAYFUL = ['哈哈', '笑死', '233', '😂', '🤣', 'hhh', '嘻嘻', '嘿嘿', '噗', 'awsl', '贴贴']
const SOFT_TEASE = ['好呆', '呆呆', '呆萌', '呆头呆脑', '傻乎乎', '憨', '笨蛋', '傻瓜', '小笨蛋', '猪猪', '丑萌']
const HARD_TEASE = ['闭嘴', '差劲', '难吃', '难看', '讨厌你', '菜鸡', '真菜', '丑死', '蠢死', '笨死', '烦死', '好丑', '丑八怪', '蠢货', '没脑子', '烦人']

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
  // 玩笑/亲昵的调侃（"这鲸鱼娘好呆" / "哈哈哈笨蛋"）：不算恶意，中性处理
  if (includesAny(value, PLAYFUL) || includesAny(value, SOFT_TEASE)) {
    return wrap({ sentiment: 'neutral', intent: 'tease', boundary: 'none', severity: 0.2, shouldReply: 'yes' })
  }
  // 真的在说不好（没有玩笑标记的硬词）
  if (includesAny(value, HARD_TEASE)) {
    return wrap({ sentiment: 'critical', intent: 'tease', boundary: 'none', severity: 0.4, shouldReply: 'yes' })
  }
  if (includesAny(value, GREETING)) {
    return wrap({ sentiment: 'neutral', intent: 'greeting', boundary: 'none', severity: 0.3, shouldReply: 'maybe' })
  }
  return wrap({ sentiment: 'neutral', intent: 'question', boundary: 'none', severity: 0.2, shouldReply: 'maybe' })
}
