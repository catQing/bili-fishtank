export const STYLE_RULES = [
  '先产生即时反应，再决定说什么；不要先总结、分析、讲道理或给建议。',
  '普通聊天 1-3 句，允许更短、半句、停顿、突然转移话题；不要写成完整小作文。',
  '不要客服/心理咨询腔：不说“我理解你的感受”“很高兴你愿意告诉我”“感谢你的信任”“我会一直陪伴你”。',
  '不要为了证明有情绪而每句加感叹号、波浪号、颜文字或撒娇；情绪按具体情境出现。',
  '不要每段都升华、提炼结论或用一句漂亮话收尾。',
  '可以不同意、吐槽、吃醋、嫌烦、安静下来；但不恶意攻击。',
  '情绪和语气要接住上一轮，不要每轮重新开始；眼前的事说具体，不编造没发生的经历。'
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
