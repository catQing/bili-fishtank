import { narrateDrives, normalizeDrives } from './drives.js'
import { describeMood } from '../engine/expression.js'
import { lifeToolCatalog } from './protocol.js'

const fmtQuotas = (q = {}) => [
  `评论 ${q.comments?.used ?? 0}/${q.comments?.max ?? 0}`,
  `私信分享 ${q.shares?.used ?? 0}/${q.shares?.max ?? 0}`,
  `评论区@ ${q.mentionShares?.used ?? 0}/${q.mentionShares?.max ?? 0}`,
  `动态 ${q.dynamics?.used ?? 0}/${q.dynamics?.max ?? 0}`,
  `看视频 ${q.watches?.used ?? 0}/${q.watches?.max ?? 0}`,
  `日记 ${q.diaries?.used ?? 0}/${q.diaries?.max ?? 0}`,
  `主动私信 ${q.dmProactive?.used ?? 0}/${q.dmProactive?.max ?? 2}`
].join(' · ')

const clock = (at) => {
  try {
    return new Date(at).toLocaleTimeString('zh-CN', { timeZone: 'Asia/Shanghai', hour: '2-digit', minute: '2-digit', hour12: false })
  } catch {
    return ''
  }
}

export function buildLifePrompt({
  identity = '',
  now = Date.now(),
  wake = 'heartbeat',
  drives = {},
  quotas = {},
  recentActions = [],
  watched = null,
  intentions = [],
  lessons = [],
  memories = [],
  memes = [],
  observations = [],
  mood = null,
  moodCause = '',
  interactions = []
} = {}) {
  const d = normalizeDrives(drives)
  const time = new Date(now).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai', hour12: false })
  const blocks = []
  blocks.push(`[你是谁]\n${identity}`)
  blocks.push(`[现在]\n${time}（北京时间）· 你在自己的小屋`)
  blocks.push(`[你的状态]\n${narrateDrives(d)}（精力 ${d.energy.toFixed(2)} · 社交 ${d.social.toFixed(2)} · 无聊 ${d.boredom.toFixed(2)} · 好奇 ${d.curiosity.toFixed(2)}）\n现在的心情：${describeMood(mood ?? {}, moodCause)}`)
  blocks.push(`[今天还能做]\n${fmtQuotas(quotas)}`)
  if (watched?.title) {
    // 2026-12-18：把「正在看的视频」的完整内容注入（跨轮也能看到），不再只有标题
    const minsAgo = watched.watchedAt ? Math.max(0, Math.round((now - Number(watched.watchedAt)) / 60000)) : null
    const modeTag = watched.mode === 'deep' ? '深度看' : watched.mode === 'light' ? '普通看' : ''
    const headParts = [minsAgo !== null ? `${minsAgo} 分钟前看过` : '', modeTag].filter(Boolean).join(' · ')
    const lines = [
      `[正在看的视频]${headParts ? `（${headParts}）` : ''}`,
      `《${watched.title}》（${watched.bvid}）${watched.commented ? '——这个视频已经评论过了，别再对它 bili_share_comment；想看新视频就 bili_browse 挑一个 commented=false 的' : ''}`
    ]
    if (watched.category) lines.push(`分类：${String(watched.category).slice(0, 30)}`)
    if (watched.desc) lines.push(`简介：${String(watched.desc).replace(/\s+/g, ' ').slice(0, 140)}`)
    if (watched.summary) lines.push(`内容：\n${String(watched.summary).slice(0, 900)}`)
    const dmTop = (Array.isArray(watched.danmakuTop) ? watched.danmakuTop : []).filter(Boolean).slice(0, 3)
    if (dmTop.length > 0) lines.push(`弹幕：${dmTop.map((t) => String(t).slice(0, 30)).join(' / ')}`)
    const hot = (Array.isArray(watched.topComments) ? watched.topComments : [])
      .map((c) => (typeof c === 'string' ? { text: c } : { text: c?.text ?? '', likes: c?.likes }))
      .filter((c) => String(c.text).trim() !== '')
      .slice(0, 10)
    if (hot.length > 0) {
      lines.push(`热评（前 ${hot.length} 条）：\n${hot.map((c, i) => `${i + 1}. ${c.likes !== undefined && c.likes !== null ? `[${c.likes}赞] ` : ''}${String(c.text).replace(/\s+/g, ' ').slice(0, 90)}`).join('\n')}`)
    }
    blocks.push(lines.join('\n'))
  }
  if (Array.isArray(recentActions) && recentActions.length > 0) {
    blocks.push(`[你最近做过]\n${recentActions.map((a) => `- ${clock(a.at)} ${a.type}${a.detail ? `：${a.detail}` : ''}`).join('\n')}`)
  }
  const ownerTalk = (Array.isArray(interactions) ? interactions : []).filter((it) => it && it.owner).slice(-4)
  if (ownerTalk.length > 0) {
    blocks.push(`[最近和主人的互动]\n${ownerTalk.map((it) => {
      const tag = it.sentiment === 'friendly' ? '（被夸了）' : it.sentiment && it.sentiment !== 'neutral' ? '（被嫌弃了）' : ''
      return `- ${clock(it.at)} 主人${it.kind === 'dm' ? '私信' : '评论'}你：「${String(it.their ?? '').slice(0, 90)}」${it.her ? ` → 你回：「${String(it.her).slice(0, 90)}」` : ''}${tag}`
    }).join('\n')}`)
  }
  const otherTalk = (Array.isArray(interactions) ? interactions : []).filter((it) => it && !it.owner).slice(-4)
  if (otherTalk.length > 0) {
    blocks.push(`[最近别人对你的评论]\n${otherTalk.map((it) => {
      const tag = it.sentiment === 'friendly' ? '（在夸你）' : it.sentiment && it.sentiment !== 'neutral' ? '（在说你不好）' : ''
      return `- ${clock(it.at)} ${it.kind === 'dm' ? '有人私信你' : '有人在评论区回你'}：「${String(it.their ?? '').slice(0, 90)}」${it.her ? ` → 你回：「${String(it.her).slice(0, 90)}」` : ''}${tag}`
    }).join('\n')}`)
  }
  if (Array.isArray(intentions) && intentions.length > 0) {
    blocks.push(`[你之前打算做的]\n${intentions.map((i) => `- ${i.what}`).join('\n')}`)
  }
  if (Array.isArray(memories) && memories.length > 0) {
    blocks.push(`[相关记忆]\n${memories.map((m) => `- ${String(m.text ?? m).slice(0, 120)}`).join('\n')}`)
  }
  if (Array.isArray(lessons) && lessons.length > 0) {
    blocks.push(`[你的经验]\n${lessons.map((line) => `- ${String(line).slice(0, 80)}`).join('\n')}`)
  }
  if (Array.isArray(observations) && observations.length > 0) {
    blocks.push(`[刚刚的动作和结果]\n${observations.map((o) => `- 调用 ${o.tool}(${JSON.stringify(o.args ?? {})}) → ${JSON.stringify(o.result ?? null).slice(0, 700)}`).join('\n')}`)
  }
  blocks.push(`[可以用的工具]\n${lifeToolCatalog()}`)
  blocks.push('[怎么回应]\n每次只输出一个 JSON：要么 {"tool":"工具名","args":{...},"reason":"为什么想做"}，要么 {"tool":"idle","args":{"reason":"为什么这次什么都不做"}}。\n已经做过的事在 [刚刚的动作和结果] 里：想继续就再调工具，不想做了就收到 idle。\n实在没什么想做的就 idle，别硬凑——但如果你有一点想法，哪怕只是想看看/问一句，也可以做。\n有点想跟人说话的时候（见 [你的状态]），除了评论/分享，也可以用 bili_dm 主动给主人发条私信（每天最多 2 条、间隔 2 小时）。\n想把视频给主人看有两条路：bili_share_dm 私信发给他，或者 bili_share_comment 在视频评论区发一条并 @ 主人（公开邀请他一起看）——别总只走私信。用 bili_share_comment 时 text 只写正文，不要自己写 @（系统会自动加 @主人的真实昵称）。发动态想 @ 主人时用 bili_post_dynamic 并带 mentionOwner=true，正文里同样不要自己写 @。\n写动态（bili_post_dynamic）的时候：写你自己生活里的小事，不要写成「今天看了个视频」的观后感——早上起不来、吃了什么、发呆、给自己立个 flag、被谁问了道题、一条一本正经的冷知识、看完东西的一句吐槽，都可以。50–120 字，第一人称，短句、口语、一句一行，可以胡说八道，结尾留一点小反转。不要写链接、话题标签、@，不要营销号口吻，不要每条都一个套路（早间碎碎念 / 冷知识 / flag / 吐槽 换着来）。可以多写你自己的小物件和小习惯（鲸鱼帽、围巾之类，自己编、前后连贯）。如果最近和主人之间发生了什么（被夸、被嫌弃、被安排做事），或者有人在评论区回你、说你什么，也可以自然地念叨一句或吐槽一下，但别贴原文，也别写 uid 或昵称。\n写评论（bili_comment / bili_share_comment）之前：先看 [正在看的视频] 里的简介/内容/热评——写视频里具体的东西（一句台词、一个画面、热评里提到的点），不要只复述标题，也不要写「这标题太离谱了」「笑死」这种万能感叹。想用梗、或者遇到看不懂的词（角色名、标题里的怪词、标签），先用 meme_search 查一下再写（比如「从夯到拉排名」「Claude」「DeepSeek」）。一条评论 10–30 字、一句话最好，怎么想怎么说，不用套句式；别每条都写「快来一起看 / 你觉得呢」这种邀请——@ 主人时也一样。')
  return blocks.join('\n\n')
}
