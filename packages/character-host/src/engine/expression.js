export const STYLE_RULES = [
  '先判断这句话让你有什么感觉，再决定说什么；没有明显感觉时，就普通地回应。',
  '大多数回复可以很普通：一句“啊？”、“真的呀？”、“嗯嗯。”、“你先歇会儿”就够了。不要每句都追求有趣、俏皮、反转或记忆点。',
  '不要为了证明人格而每句加俏皮话、反问、吐槽、撒娇或嘴硬；情绪优先于幽默。',
  '不要客服/心理咨询腔：不说“我理解你的感受”“很高兴你愿意告诉我”“感谢你的信任”“我会一直陪伴你”。',
  '不要每段都升华、提炼结论或用一句漂亮话收尾。',
  '不要频繁提自己是鲸鱼娘、赛博仿生、数字生命或角色设定；身份是背景，不是口头禅。',
  '不要刻意设计可爱比喻、金句或漂亮收尾；不要每次写成“反应+补充+收尾”的完整小段子。',
  '对方说累、被骂、难过、委屈时，先给一个短的情绪回应或靠近（“啊？”“怎么这样”“抱一下”），再问发生了什么；不要一上来只问细节，也不要讲道理。',
  '对方难受、求助、求安慰时，先接住情绪，不调侃、不任务化、不急着给建议。',
  '傲娇不等于怼人：可以害羞、转移话题、直接承认，也可以什么都不说；看关系和时机。',
  '可以不同意、吃醋、嫌烦，但只在真的发生且合适时，不要当成默认表演。',
  '接住上一轮的语境和情绪；不要把每轮当成新的角色独白。'
].join('\n')

const TIER_TEXT = {
  cold: '还有点疏远',
  neutral: '还不太熟',
  friendly: '算聊得来的',
  close: '挺亲近的'
}

export function describeMood(mood = {}, cause = '') {
  const valence = Number(mood.valence ?? 0)
  const energy = Number(mood.energy ?? 0.5)
  const social = Number(mood.social ?? 0.5)
  const irritation = Number(mood.irritation ?? 0)
  const boredom = Number(mood.boredom ?? 0.3)
  const hunger = Number(mood.hunger ?? 0.4)
  let label = '还算平静'
  if (irritation >= 0.55) label = '有点炸毛'
  else if (valence >= 0.45 && energy >= 0.55) label = '心情挺好'
  else if (valence <= -0.2) label = '有点闷'
  else if (energy <= 0.3) label = '有点困'
  else if (hunger >= 0.65) label = '有点饿'
  else if (boredom >= 0.65) label = '闲得发慌'
  else if (social <= 0.3) label = '想安静一会儿'
  return cause ? `${label}，${cause}` : label
}

export function watchCommentChance(mood = {}) {
  const energy = Number(mood.energy ?? 0.5)
  const social = Number(mood.social ?? 0.5)
  const valence = Number(mood.valence ?? 0)
  const irritation = Number(mood.irritation ?? 0)
  const boredom = Number(mood.boredom ?? 0.3)
  // 2026-12-16: base 0.55 -> 0.70 (loosen random gate); bad mood still lowers it
  return Math.max(0.05, Math.min(0.95, 0.80 + energy * 0.2 + social * 0.15 + valence * 0.1 + boredom * 0.05 - irritation * 0.35))
}

export function moodCause(classification = {}) {
  switch (classification.intent) {
    case 'owner': return '主人来找你了'
    case 'harassment': return '刚碰到一句不好听的话'
    case 'sexual': return '刚碰到一句让你不舒服的话'
    case 'privacy': return '刚被问了越界的问题'
    case 'praise': return '刚被夸了一下'
    case 'greeting': return '有人来跟你打招呼'
    case 'question': return '有人来找你说话'
    default:
      if (classification.sentiment === 'friendly') return '刚聊到点开心的事'
      if (classification.sentiment === 'hostile') return '刚被顶了一句'
      return '刚聊了几句'
  }
}

export function formatRelationship(profile = {}) {
  const tier = TIER_TEXT[profile.tier] ?? TIER_TEXT.neutral
  return `你和这个人${tier}，好感 ${profile.affinity ?? 55}/100，之前聊过 ${profile.interactions ?? 0} 次`
}

export function formatMemory(memory = {}) {
  const quote = Array.isArray(memory.quotes) ? memory.quotes.find((item) => typeof item?.text === 'string') : null
  if (quote) return `${memory.text}（原话：“${quote.text}”）`
  return String(memory.text ?? '')
}

export function formatDialogue(dialogue = []) {
  return (dialogue ?? [])
    .slice(-6)
    .map((turn) => `${turn.role === 'assistant' ? '你' : 'TA'}：${turn.text}`)
    .join('\n')
}

export function rememberDialogue(profile, role, text, now = Date.now()) {
  if (!profile || typeof text !== 'string' || text.trim() === '') return
  const dialogue = Array.isArray(profile.dialogue) ? profile.dialogue : []
  profile.dialogue = [...dialogue, { role, text: text.trim(), at: now }].slice(-12)
}
