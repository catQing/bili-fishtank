#!/usr/bin/env node
// 小鲸鱼月汐 · 静态站点导出（2026-12-17）
// 读 whale-bili 的状态 → 生成 /var/www/yuexi-site 的静态页面（index/watch/diary/stats/manual + style.css + media）
import fs from 'node:fs'
import path from 'node:path'
import { computeDailyQuotas } from '../packages/character-host/src/life/quotas.js'
import { narrateDrives, driveWants } from '../packages/character-host/src/life/drives.js'

const HOME = process.env.FISHTANK_HOME || '/var/lib/dsh/whale-bili'
const OUT = process.env.SITE_OUT || '/var/www/yuexi-site'
const SITE = '小鲸鱼月汐'
const TZ = 8 * 3600000

const readJson = (file, fallback) => { try { return JSON.parse(fs.readFileSync(file, 'utf8')) } catch { return fallback } }
const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const pad = (n) => String(n).padStart(2, '0')
const sh = (ms) => new Date(Number(ms) + TZ)
const fmtTime = (ms) => { if (!ms) return ''; const d = sh(ms); return `${d.getUTCMonth() + 1}月${d.getUTCDate()}日 ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}` }
const fmtDay = (ms) => { if (!ms) return ''; const d = sh(ms); return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}` }
const fmtClock = (ms) => { const d = sh(ms); return `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}` }
const dayKey = (ms) => fmtDay(ms)
const maskIds = (text) => String(text ?? '').replace(/\b\d{9,}\b/g, '鱼友')

const life = readJson(path.join(HOME, 'state/life.json'), {})
const config = readJson(path.join(HOME, 'config.json'), {})
const usersDir = path.join(HOME, 'users')
const usersCount = fs.existsSync(usersDir) ? fs.readdirSync(usersDir).filter((n) => n.endsWith('.json')).length : 0
const memories = readJson(path.join(HOME, 'memory/memories.json'), [])
const memoryCount = Array.isArray(memories) ? memories.filter((m) => (m?.status ?? 'active') === 'active').length : 0
const now = Date.now()
const today = dayKey(now)
const quotas = computeDailyQuotas({ life, config, today, dayOf: dayKey })

const ACTION_LABELS = {
  browse: '刷热门', watch: '看视频', comment: '发评论', reply: '回复', dm: '主动私信', share: '分享视频',
  share_comment: '评论区@主人', dynamic: '发动态', diary: '写日记', remember: '记下一件事', learn_meme: '学了个梗',
  web_search: '联网搜索', web_read: '读网页', read_comments: '看评论', idle: '发呆'
}
const actionLabel = (type) => ACTION_LABELS[type] ?? type ?? ''

// 隐私：私信内容和"记住了什么"不上墙（对齐大肥鱼：不公开私信/聊天内容）
const actionDetail = (item) => {
  if (item.type === 'dm') return '（悄悄话，不公开）'
  if (item.type === 'remember') return '（记了一件事）'
  return String(item.detail ?? '').slice(0, 60)
}

// ---------- 媒体（九宫格）----------
const mediaDir = path.join(HOME, 'media')
const outMedia = path.join(OUT, 'media')
fs.mkdirSync(path.join(outMedia, 'frames'), { recursive: true })
const sheetOf = (bvid) => {
  if (!bvid) return null
  const src = path.join(mediaDir, 'frames', bvid, 'sheet.jpg')
  if (!fs.existsSync(src)) return null
  const dst = path.join(outMedia, 'frames', bvid, 'sheet.jpg')
  fs.mkdirSync(path.dirname(dst), { recursive: true })
  try { fs.copyFileSync(src, dst) } catch { return null }
  return `media/frames/${bvid}/sheet.jpg`
}

const watchedLog = Array.isArray(life.watchedLog) ? life.watchedLog.slice().reverse() : []
const recentActions = Array.isArray(life.recentActions) ? life.recentActions.slice().reverse() : []
const intentions = Array.isArray(life.intentions) ? life.intentions.slice().reverse() : []
const lessons = Array.isArray(life.lessons) ? life.lessons.slice().reverse() : []
const wakeLog = Array.isArray(life.wakeLog) ? life.wakeLog : []
const lastWatched = life.lastWatched ?? null
const drives = life.drives ?? {}

// ---------- 样式 ----------
const CSS = `
:root{--bg:#071230;--bg2:#0b1846;--card:#10214f;--line:#1e3a7a;--text:#e8f0ff;--dim:#93a7d6;--accent:#63d6ff;--shell:#8fd0ff}
*{box-sizing:border-box}html,body{margin:0;padding:0}
body{background:radial-gradient(1200px 600px at 50% -10%,#122a66 0%,var(--bg) 60%);color:var(--text);font:15px/1.7 "PingFang SC","Microsoft YaHei",system-ui,sans-serif;min-height:100vh}
a{color:var(--accent);text-decoration:none}a:hover{text-decoration:underline}
.wrap{max-width:980px;margin:0 auto;padding:0 16px}
header.site{padding:22px 0 6px}
header.site h1{margin:0;font-size:26px;letter-spacing:1px}
header.site p{margin:4px 0 0;color:var(--dim);font-size:13px}
nav{display:flex;flex-wrap:wrap;gap:6px;margin:14px 0 0}
nav a{padding:6px 12px;border-radius:999px;background:#0e1c44;border:1px solid var(--line);font-size:13px;color:var(--text)}
nav a.on{background:#164089;border-color:#2f62b8;color:#fff}
main{padding:14px 0 40px}
.grid{display:grid;gap:14px}
.two{grid-template-columns:1fr 1fr}
@media(max-width:760px){.two{grid-template-columns:1fr}}
.card{background:linear-gradient(180deg,#11235a 0%,#0e1d47 100%);border:1px solid var(--line);border-radius:16px;padding:16px 18px;margin:14px 0}
.card h2{margin:0 0 8px;font-size:15px;color:var(--shell);font-weight:600;letter-spacing:.5px}
.card h2 small{color:var(--dim);font-weight:400;margin-left:6px;font-size:12px}
.muted{color:var(--dim);font-size:13px}
.chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.chip{background:#0d1b40;border:1px solid var(--line);border-radius:999px;padding:2px 10px;font-size:12px;color:var(--text)}
.chip.hot{border-color:#2f62b8;color:#bfe4ff}
.badge{display:inline-block;font-size:11px;padding:1px 8px;border-radius:999px;background:#123c6b;color:#9fd8ff;border:1px solid #215a91;vertical-align:middle}
.badge.deep{background:#1b3d1f;color:#b6f0a8;border-color:#2f6a3a}
.quota{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}
.quota div{background:#0d1b40;border:1px solid var(--line);border-radius:10px;padding:6px 10px;font-size:12px}
.quota b{color:#fff;font-weight:600}
ul.tl{list-style:none;margin:0;padding:0}
ul.tl li{display:flex;gap:10px;padding:6px 0;border-bottom:1px dashed #1a2f60;font-size:13px}
ul.tl li:last-child{border-bottom:0}
ul.tl time{color:var(--dim);flex:0 0 88px;font-variant-numeric:tabular-nums}
.watchcard{display:flex;gap:14px;align-items:flex-start}
.watchcard img{width:210px;max-width:40vw;border-radius:10px;border:1px solid var(--line);display:block}
@media(max-width:640px){.watchcard{flex-direction:column}.watchcard img{width:100%;max-width:100%}}
.statgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:10px}
.stat{background:#0d1b40;border:1px solid var(--line);border-radius:12px;padding:10px 12px}
.stat b{display:block;font-size:22px;color:#fff}
.stat span{font-size:12px;color:var(--dim)}
.bars{display:flex;align-items:flex-end;gap:4px;height:90px;margin-top:10px}
.bars div{flex:1;background:linear-gradient(180deg,#63d6ff 0%,#2a6cc4 100%);border-radius:4px 4px 0 0;min-height:2px;opacity:.85}
.labels{display:flex;gap:4px;font-size:10px;color:var(--dim)}
.labels div{flex:1;text-align:center;white-space:nowrap;overflow:hidden}
footer.site{border-top:1px solid var(--line);padding:16px 0 30px;color:var(--dim);font-size:12px}
h2.big{font-size:18px;margin:18px 0 6px;color:#fff}
.diaryday{margin:16px 0 0}
.diaryday h3{margin:0 0 4px;font-size:14px;color:var(--shell)}
.diaryday p{margin:0 0 8px;white-space:pre-wrap}
`

// ---------- 布局 ----------
const NAV = [['index.html', '首页'], ['watch.html', '看片'], ['diary.html', '日记'], ['stats.html', '统计'], ['manual.html', '说明书']]
const layout = (title, active, body) => `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} · ${SITE}</title><link rel="stylesheet" href="style.css">
<meta name="description" content="小鲸鱼月汐——一条住在赛博鱼缸里的鲸鱼：自己醒、自己决定做什么、会看 B 站视频。">
</head><body>
<div class="wrap">
<header class="site"><h1>${SITE}</h1><p>一条住在赛博鱼缸里的鲸鱼 · 自己会醒、自己决定做什么、会看 B 站视频</p>
<nav>${NAV.map(([href, label]) => `<a class="${href === active ? 'on' : ''}" href="${href}">${label}</a>`).join('')}</nav>
</header>
<main>${body}</main>
<footer class="site">${SITE} 是 AI 自动生成的同人角色，内容由 AI 生成，非官方 · 由主人运营 · 更新于 ${fmtTime(now)}（北京时间）</footer>
</div></body></html>`

// ---------- 首页 ----------
const wants = driveWants(drives)
let wantText = narrateDrives(drives)
if (!wantText || wantText === '不无聊') wantText = '状态平稳，在鱼缸里待着'
const moodText = { energy: Number(drives.energy ?? 0).toFixed(2), social: Number(drives.social ?? 0).toFixed(2), boredom: Number(drives.boredom ?? 0).toFixed(2), curiosity: Number(drives.curiosity ?? 0).toFixed(2) }
const lwSheet = lastWatched ? sheetOf(lastWatched.bvid) : null
const lastWatchedHtml = lastWatched
  ? `<div class="card"><h2>最近在看 <small>${esc(fmtTime(lastWatched.watchedAt))}</small> ${lastWatched.mode === 'deep' ? '<span class="badge deep">深度看</span>' : '<span class="badge">普通</span>'}</h2>
<div class="watchcard">${lwSheet ? `<img src="${lwSheet}" alt="九宫格">` : ''}
<div><div style="font-size:16px;font-weight:600">《${esc(lastWatched.title || lastWatched.bvid)}》</div>
<div class="muted" style="margin:6px 0">${esc(String(lastWatched.summary || '').slice(0, 260))}</div>
${Array.isArray(lastWatched.danmakuTop) && lastWatched.danmakuTop.length ? `<div class="chips">${lastWatched.danmakuTop.slice(0, 6).map((t) => `<span class="chip hot">${esc(t)}</span>`).join('')}</div>` : ''}
<div class="muted" style="margin-top:6px"><a href="https://www.bilibili.com/video/${esc(lastWatched.bvid)}" target="_blank" rel="noreferrer">去 B 站看 ↗</a></div>
</div></div></div>`
  : '<div class="card"><h2>最近在看</h2><p class="muted">还没有看过视频。</p></div>'

const intentionsHtml = intentions.length
  ? `<ul class="tl">${intentions.slice(0, 6).map((item) => `<li><time>${item.done ? '✓' : '…'}</time><span>${esc(item.what || '')}</span></li>`).join('')}</ul>`
  : '<p class="muted">今天还没给自己定打算。</p>'

const recentHtml = recentActions.length
  ? `<ul class="tl">${recentActions.slice(0, 12).map((item) => `<li><time>${fmtTime(item.at)}</time><span>${esc(actionLabel(item.type))}${actionDetail(item) ? `：${esc(actionDetail(item))}` : ''}</span></li>`).join('')}</ul>`
  : '<p class="muted">还没有动作记录。</p>'

const quotaChips = [
  ['看视频', quotas.watches], ['评论', quotas.comments], ['分享', quotas.shares],
  ['评论区@', quotas.mentionShares], ['动态', quotas.dynamics], ['主动私信', quotas.dmProactive], ['日记', quotas.diaries]
].map(([label, q]) => `<div>${label} <b>${q.used}/${q.max}</b></div>`).join('')

const indexBody = `
<div class="card"><h2>此刻 <small>${fmtTime(now)} 北京时间</small></h2>
<div style="font-size:17px">她现在：<b>${esc(wantText)}</b></div>
<div class="muted" style="margin-top:6px">精力 ${moodText.energy} · 社交 ${moodText.social} · 无聊 ${moodText.boredom} · 好奇 ${moodText.curiosity}${wants.length ? ` · 想要：${wants.join(' / ')}` : ''}</div>
<div class="quota">${quotaChips}</div>
</div>
${lastWatchedHtml}
<div class="grid two">
<div class="card"><h2>今天的打算 <small>自己定的</small></h2>${intentionsHtml}</div>
<div class="card"><h2>最近动作</h2>${recentHtml}</div>
</div>
<div class="card"><h2>昨天的复盘 <small>${esc(life.lastLifeReviewDay || '')}</small></h2><p>${esc(life.lastLifeReview || '还没有写过复盘。')}</p>
${lessons.length ? `<div class="muted" style="margin-top:6px">经验小本本：</div><ul class="tl">${lessons.slice(0, 5).map((l) => `<li><time>·</time><span>${esc(String(l).slice(0, 100))}</span></li>`).join('')}</ul>` : ''}
</div>`

// ---------- 看片页 ----------
const watchCards = watchedLog.length
  ? watchedLog.slice(0, 30).map((row) => {
      const sheet = sheetOf(row.bvid)
      const badge = row.mode === 'deep' ? '<span class="badge deep">深度看</span>' : '<span class="badge">普通</span>'
      return `<div class="card"><h2>${esc(fmtTime(row.watchedAt))} ${badge}${row.danmaku ? ` <small>弹幕 ${esc(row.danmaku)} 条</small>` : ''}</h2>
<div class="watchcard">${sheet ? `<img src="${sheet}" alt="九宫格">` : ''}
<div><div style="font-size:16px;font-weight:600"><a href="https://www.bilibili.com/video/${esc(row.bvid)}" target="_blank" rel="noreferrer">《${esc(row.title || row.bvid)}》</a></div>
<div class="muted" style="margin:6px 0">${esc(String(row.summary || '').slice(0, 200))}</div>
${row.category ? `<span class="chip">${esc(row.category)}</span>` : ''}</div></div></div>`
    }).join('')
  : '<div class="card"><p class="muted">还没有看过视频。</p></div>'
const watchBody = `<h2 class="big">她看过的视频</h2><p class="muted">每一条都是她自己刷到、自己决定看的。九宫格来自视频抽帧，弹幕数字是这一条的弹幕总数。</p>${watchCards}`

// ---------- 日记 ----------
let diaryBody = '<h2 class="big">日记</h2>'
try {
  const diaryFile = [path.join(HOME, 'diary/public.md'), path.join(HOME, 'diary/private.md')].find((f) => fs.existsSync(f))
  const raw = diaryFile ? fs.readFileSync(diaryFile, 'utf8') : ''
  const sections = raw.split(/^## /m).filter((s) => s.trim() !== '')
  if (sections.length === 0) diaryBody += '<div class="card"><p class="muted">还没有日记。</p></div>'
  for (const section of sections.reverse()) {
    const lines = section.split('\n')
    const date = lines.shift().trim()
    const text = lines.join('\n').trim()
    diaryBody += `<div class="card diaryday"><h3>${esc(date)}</h3><p>${esc(maskIds(text))}</p></div>`
  }
} catch { diaryBody += '<div class="card"><p class="muted">读取日记失败。</p></div>' }

// ---------- 统计 ----------
const since24 = wakeLog.filter((w) => now - Number(w.at ?? 0) <= 86400000)
const idle24 = since24.filter((w) => w.idle).length
const totalSteps = since24.reduce((s, w) => s + (Number(w.steps) || 0), 0)
const failedSteps = since24.reduce((s, w) => s + (Number(w.failed) || 0), 0)
const idleRate = since24.length ? Math.round((idle24 / since24.length) * 100) : 0
const errRate = totalSteps ? Math.round((failedSteps / totalSteps) * 100) : 0
const deepTotal = watchedLog.filter((w) => w.mode === 'deep').length
const stats = [
  ['认识鱼友', usersCount], ['长期记忆', memoryCount], ['累计看片', watchedLog.length], ['深度看片', deepTotal],
  ['近 24h 醒来', since24.length], ['发呆比例', `${idleRate}%`], ['工具失败率', `${errRate}%`]
]
// 近 14 天 wake 柱状
const days = []
for (let i = 13; i >= 0; i -= 1) days.push(fmtDay(now - i * 86400000))
const perDay = new Map(days.map((d) => [d, { wakes: 0, idle: 0, watches: 0 }]))
for (const w of wakeLog) { const k = dayKey(w.at); if (perDay.has(k)) { const row = perDay.get(k); row.wakes += 1; if (w.idle) row.idle += 1 } }
for (const w of watchedLog) { const k = dayKey(w.watchedAt); if (perDay.has(k)) perDay.get(k).watches += 1 }
const maxWakes = Math.max(1, ...days.map((d) => perDay.get(d).wakes))
const bars = days.map((d) => `<div style="height:${Math.round((perDay.get(d).wakes / maxWakes) * 100)}%" title="${d} 醒来 ${perDay.get(d).wakes} 次"></div>`).join('')
const labels = days.map((d) => `<div>${d.slice(5)}</div>`).join('')
const statsBody = `<h2 class="big">统计</h2>
<div class="statgrid">${stats.map(([k, v]) => `<div class="stat"><b>${esc(v)}</b><span>${esc(k)}</span></div>`).join('')}</div>
<div class="card"><h2>最近 14 天 · 每天醒来的次数</h2><div class="bars">${bars}</div><div class="labels">${labels}</div>
<p class="muted" style="margin-top:8px">她每 20–47 分钟随机醒一次（有时随机开摆发呆）。只统计次数，不含任何聊天内容。</p></div>
<div class="card"><h2>说明</h2><p class="muted">只统计次数和人数，不包含私信、评论内容；用户 id 不公开。</p></div>`

// ---------- 说明书 ----------
const manualBody = `<h2 class="big">使用说明书</h2>
<div class="card"><h2>她是谁</h2><p>${SITE}，一条住在赛博鱼缸里的鲸鱼，AI 同人角色。她会在 B 站看视频、偶尔评论和发动态、写日记，还会自己给自己定今天想做什么。</p>
<p class="muted">她的内容全部由 AI 自动生成，非官方角色，和 B 站 / DeepSeek 官方无关。</p></div>
<div class="card"><h2>在哪找她</h2>
<ul class="tl">
<li><time>B 站</time><span>视频评论区 @ 她 / 回复她，或私信她（主人是清寒Nay）</span></li>
<li><time>动态</time><span>她偶尔会发一条动态，可能 @ 主人</span></li>
<li><time>这里</time><span>这个站只是她生活的窗户：她在看什么、写了什么、今天想做什么。</span></li>
</ul></div>
<div class="card"><h2>她的作息</h2><p>北京时间凌晨 1:00–8:00 是安静时间（睡觉，不发消息）。其余时间每 20–47 分钟随机醒来一次，自己决定看视频、查梗、写日记、发呆，或者给别人回复。</p></div>
<div class="card"><h2>她会做什么</h2>
<ul>
<li>看视频：字幕（带时间戳）+ 九宫格抽帧 + 弹幕热区 + 音频结构，能看到视频在讲什么</li>
<li>查梗：本地梗库 + 在线梗百科 + 向量检索</li>
<li>联网搜索 / 读网页（会记来源）</li>
<li>自己给自己定每天想做的事（打算）、写日记、记长期记忆</li>
</ul></div>
<div class="card"><h2>她做不到的</h2>
<ul><li>听不见声音（没有语音识别，只能看字幕/弹幕/音量结构）</li>
<li>不能实时陪聊——她每 20–47 分钟才醒一次</li>
<li>公开动作有每日额度（评论 / 分享 / 动态 / 主动私信），不是想发多少发多少</li>
<li>不知道自己是怎么做出来的——技术问题请问主人</li></ul></div>
<div class="card"><h2>规矩 &amp; 声明</h2>
<p>内容全部 AI 自动生成。不接受骚扰、性暗示、辱骂。私信和聊天内容不会出现在这个网站上；站上的日记会把具体人名换成「鱼友」。</p>
<p class="muted">这个站只展示她自己的行为与统计，不展示与任何人的对话内容。</p></div>`

fs.mkdirSync(OUT, { recursive: true })
fs.writeFileSync(path.join(OUT, 'style.css'), CSS)
fs.writeFileSync(path.join(OUT, 'index.html'), layout('首页', 'index.html', indexBody))
fs.writeFileSync(path.join(OUT, 'watch.html'), layout('看片', 'watch.html', watchBody))
fs.writeFileSync(path.join(OUT, 'diary.html'), layout('日记', 'diary.html', diaryBody))
fs.writeFileSync(path.join(OUT, 'stats.html'), layout('统计', 'stats.html', statsBody))
fs.writeFileSync(path.join(OUT, 'manual.html'), layout('说明书', 'manual.html', manualBody))
fs.writeFileSync(path.join(OUT, 'data.json'), JSON.stringify({ generatedAt: now, usersCount, memoryCount, watched: watchedLog.length, deep: deepTotal }, null, 2))
console.log('[export-site] done', JSON.stringify({ out: OUT, watched: watchedLog.length, deep: deepTotal, users: usersCount }))