#!/usr/bin/env node
// 小鲸鱼月汐 · 静态站点导出（博客风 · 2026-12-17）
import fs from 'node:fs'
import path from 'node:path'
import { computeDailyQuotas } from '../packages/character-host/src/life/quotas.js'
import { narrateDrives, driveWants } from '../packages/character-host/src/life/drives.js'

const HOME = process.env.FISHTANK_HOME || '/var/lib/dsh/whale-bili'
const OUT = process.env.SITE_OUT || '/var/www/yuexi-site'
const SITE = '小鲸鱼月汐'
const TZ = 8 * 3600000
const BG_FILES = ['01-harbor', '02-rain-street', '03-cat-warm', '04-maid-water', '05-radio', '06-festival', '07-aurora-cat']

const readJson = (file, fallback) => { try { return JSON.parse(fs.readFileSync(file, 'utf8')) } catch { return fallback } }
const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const pad = (n) => String(n).padStart(2, '0')
const sh = (ms) => new Date(Number(ms) + TZ)
const fmtTime = (ms) => { if (!ms) return ''; const d = sh(ms); return `${d.getUTCMonth() + 1}月${d.getUTCDate()}日 ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}` }
const fmtDay = (ms) => { if (!ms) return ''; const d = sh(ms); return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}` }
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

// ---------- 日记 ----------
let diaryEntries = []
try {
  const diaryFile = [path.join(HOME, 'diary/public.md'), path.join(HOME, 'diary/private.md')].find((f) => fs.existsSync(f))
  const raw = diaryFile ? fs.readFileSync(diaryFile, 'utf8') : ''
  diaryEntries = raw.split(/^## /m).filter((s) => s.trim() !== '').map((section) => {
    const lines = section.split('\n')
    const date = lines.shift().trim()
    return { date, text: lines.join('\n').trim() }
  }).reverse()
} catch {}

// ---------- 样式（博客风）----------
const CSS = `
*{box-sizing:border-box}html,body{margin:0;padding:0}
:root{--bg:#070b16;--panel:#0e1626;--line:#1b2740;--line2:#24344f;--text:#e8eefb;--dim:#8b9cb8;--cyan:#5cc8ff;--cyan2:#2f7fd8}
body{font:15px/1.75 -apple-system,"PingFang SC","Microsoft YaHei",system-ui,sans-serif;color:var(--text);background:var(--bg);min-height:100vh}
a{color:#8fd8ff;text-decoration:none}a:hover{text-decoration:underline}
.wrap{max-width:1080px;margin:0 auto;padding:0 20px}
/* hero */
.hero{position:relative;height:430px;background-size:cover;background-position:center 35%;overflow:hidden}
.hero::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(4,8,18,.34) 0%,rgba(4,8,18,.42) 40%,rgba(7,11,22,.88) 88%,#070b16 100%)}
.hero .topbar{position:absolute;z-index:3;top:0;left:0;right:0}
.hero .inner{position:absolute;z-index:2;left:0;right:0;bottom:54px;text-align:center}
.hero h1{margin:0;font-size:52px;line-height:1.1;font-weight:800;letter-spacing:3px;color:#fff;text-shadow:0 4px 30px rgba(0,10,40,.75)}
.hero .tagline{margin:10px 0 0;font-size:15px;color:#bfe3ff;text-shadow:0 2px 12px rgba(0,10,40,.8)}
.hero .meta{margin-top:10px;font-size:12px;color:#9fb6d8;letter-spacing:.5px}
.topbar .wrap{display:flex;align-items:center;justify-content:space-between;gap:12px;padding-top:16px;flex-wrap:wrap}
.brand{display:flex;align-items:center;gap:9px;font-weight:700;font-size:16px;color:#fff;text-shadow:0 2px 10px rgba(0,10,40,.8)}
.brand img{width:30px;height:30px;border-radius:50%;object-fit:cover;box-shadow:0 0 0 2px rgba(255,255,255,.35)}
nav{display:flex;gap:2px;padding:4px;border-radius:12px;background:rgba(10,16,30,.42);border:1px solid rgba(140,190,255,.18);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px)}
nav a{padding:5px 12px;border-radius:9px;font-size:13px;color:#d3e3f8}
nav a:hover{background:rgba(120,180,255,.14);text-decoration:none}
nav a.on{background:rgba(92,200,255,.2);color:#fff;font-weight:600}
/* layout */
main{padding:22px 0 50px}
.cols{display:grid;grid-template-columns:320px 1fr;gap:22px;align-items:start}
@media(max-width:860px){.cols{grid-template-columns:1fr}}
.card{background:linear-gradient(180deg,rgba(16,26,44,.92),rgba(11,18,32,.92));border:1px solid var(--line);border-radius:14px;padding:16px 18px;margin-bottom:18px}
.card h2{font-size:13px;letter-spacing:1.5px;color:#9fb6d8;margin:0 0 10px;font-weight:600;text-transform:uppercase}
.card h2 small{font-weight:400;letter-spacing:0;color:var(--dim);font-size:11px;margin-left:6px;text-transform:none}
/* profile */
.profile{text-align:center}
.profile img.av{width:76px;height:76px;border-radius:50%;object-fit:cover;border:2px solid rgba(92,200,255,.5);box-shadow:0 0 24px rgba(60,150,255,.3)}
.profile .name{font-size:18px;font-weight:700;margin-top:8px}
.profile .bio{font-size:12.5px;color:var(--dim);margin:6px 0 10px;line-height:1.65}
.btns{display:flex;justify-content:center;flex-wrap:wrap;gap:6px}
.btn{display:inline-block;padding:5px 12px;border-radius:9px;border:1px solid var(--line2);background:rgba(20,32,54,.8);color:#dcecff;font-size:12.5px}
.btn:hover{text-decoration:none;border-color:rgba(92,200,255,.5);color:#fff}
.btn.primary{background:rgba(60,150,230,.28);border-color:rgba(92,200,255,.45)}
/* gauges */
.gauges{display:grid;gap:6px;margin-top:12px;text-align:left}
.gauge{display:flex;align-items:center;gap:8px;font-size:12px}
.gauge .g-label{flex:0 0 52px;color:var(--dim)}
.gauge .g-bar{flex:1;height:5px;border-radius:99px;background:rgba(120,180,255,.14);overflow:hidden}
.gauge .g-bar i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#2f7fe0,#7fe0ff)}
.gauge .g-num{flex:0 0 46px;text-align:right;color:#dfeaf9;font-variant-numeric:tabular-nums;font-size:11.5px}
/* heatmap */
.heat{display:grid;grid-template-rows:repeat(7,11px);grid-auto-flow:column;grid-auto-columns:11px;gap:3px;justify-content:start}
.heat i{width:11px;height:11px;border-radius:2px;background:#141d31}
.heat i.l1{background:#1f4d78}.heat i.l2{background:#2a79b8}.heat i.l3{background:#3ea6e0}.heat i.l4{background:#7fe0ff}
.heat-cap{font-size:11.5px;color:var(--dim);margin-top:8px}
/* post list */
.posts{display:flex;flex-direction:column;gap:2px}
.post{display:flex;gap:14px;padding:11px 2px;border-bottom:1px solid rgba(120,150,200,.12);align-items:flex-start}
.post:last-child{border-bottom:0}
.post time{flex:0 0 62px;font-size:12px;color:var(--dim);font-variant-numeric:tabular-nums;padding-top:3px}
.post .body{flex:1;min-width:0}
.post .title{font-size:14.5px;font-weight:600;color:#eaf2ff;margin:0 0 2px}
.post .excerpt{font-size:12.5px;color:var(--dim);line-height:1.6;margin:0}
.post .tags{flex:0 0 auto;font-size:11px;color:#9fb6d8;padding-top:3px;display:flex;gap:8px;align-items:center}
.mk{font-size:11px;border-bottom:2px solid rgba(140,200,255,.5);color:#a9d6ff}
.mk.deep{border-bottom-color:#3aa6c9;color:#9fe7ff}
.dm{display:inline-block;font-size:12px;color:#bcd9ff;border-bottom:1px dashed rgba(140,200,255,.5);margin-right:8px}
/* section title */
.secrow{display:flex;align-items:baseline;justify-content:space-between;margin:6px 0 10px}
.secrow h2{font-size:17px;margin:0;color:#fff}
.secrow a{font-size:12px;color:var(--dim)}
.secrow a:hover{color:#8fd8ff}
/* gallery cards */
.grid3{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:16px}
.vcard{background:linear-gradient(180deg,rgba(16,26,44,.92),rgba(11,18,32,.92));border:1px solid var(--line);border-radius:14px;overflow:hidden;transition:transform .15s,border-color .15s}
.vcard:hover{transform:translateY(-2px);border-color:rgba(92,200,255,.4)}
.vcard .cover{aspect-ratio:16/9;background:#0d1626;overflow:hidden}
.vcard .cover img{width:100%;height:100%;object-fit:cover;display:block}
.vcard .body{padding:11px 13px 13px}
.vcard .t{font-size:14px;font-weight:600;color:#eaf2ff;margin:0 0 4px;line-height:1.45}
.vcard .d{font-size:11.5px;color:var(--dim)}
.vcard .e{font-size:12px;color:#9fb6d8;margin-top:6px;line-height:1.55}
.poem{font-family:"LXGW WenKai","KaiTi","STKaiti","Songti SC",serif;font-size:16px;color:#dfeaff;line-height:1.9}
footer.site{margin-top:36px;padding:16px 0 34px;border-top:1px solid var(--line);color:var(--dim);font-size:12px}
h1.page{font-size:28px;margin:8px 0 4px;color:#fff}
.lead{color:var(--dim);font-size:13px;margin:0 0 10px}
.diaryday{padding:14px 0;border-bottom:1px solid rgba(120,150,200,.12)}
.diaryday h3{margin:0 0 6px;font-size:13px;color:#8fd8ff;letter-spacing:.5px}
.diaryday p{margin:0;white-space:pre-wrap;font-family:"LXGW WenKai","KaiTi","STKaiti","Songti SC",serif;font-size:15px;color:#dfeaff;line-height:1.9}
.statgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:12px}
.stat{background:rgba(14,22,38,.9);border:1px solid var(--line);border-radius:12px;padding:12px 14px}
.stat b{display:block;font-size:24px;color:#fff;line-height:1.2}
.stat span{font-size:12px;color:var(--dim)}
.bars{display:flex;align-items:flex-end;gap:5px;height:96px;margin-top:12px;border-bottom:1px solid var(--line)}
.bars div{flex:1;background:linear-gradient(180deg,rgba(130,215,255,.85),rgba(45,120,200,.5));border-radius:5px 5px 0 0;min-height:3px}
.labels{display:flex;gap:5px;font-size:10px;color:var(--dim);margin-top:4px}
.labels div{flex:1;text-align:center;white-space:nowrap;overflow:hidden}
ul.tl{list-style:none;margin:0;padding:0}
ul.tl li{display:flex;gap:10px;padding:6px 0;border-bottom:1px dashed rgba(120,150,200,.16);font-size:13px}
ul.tl li:last-child{border-bottom:0}
ul.tl time{flex:0 0 80px;font-variant-numeric:tabular-nums;color:var(--dim)}
`

// ---------- 布局 ----------
const NAV = [['index.html', '首页'], ['watch.html', '看片'], ['diary.html', '日记'], ['stats.html', '统计'], ['manual.html', '说明书']]
const navHtml = (active) => `<nav>${NAV.map(([href, label]) => `<a class="${href === active ? 'on' : ''}" href="${href}">${label}</a>`).join('')}</nav>`
const topbar = (active) => `<div class="topbar"><div class="wrap"><a class="brand" href="index.html"><img src="media/avatar.jpg" alt="">${SITE}</a>${navHtml(active)}</div></div>`

const page = (title, active, body) => `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} · ${SITE}</title><link rel="stylesheet" href="style.css">
<link rel="icon" href="media/avatar.jpg"><link rel="apple-touch-icon" href="media/avatar.jpg">
<meta name="description" content="小鲸鱼月汐——一条住在赛博鱼缸里的鲸鱼：自己醒、自己决定做什么、会看 B 站视频。">
<meta property="og:title" content="${esc(title)} · ${SITE}"><meta property="og:type" content="website">
</head><body>
${body.startsWith('<header class="hero"') ? '' : `<div class="wrap">${topbar(active)}</div>`}
${body}
<footer class="site"><div class="wrap">${SITE} 是 AI 自动生成的同人角色，内容由 AI 生成，非官方 · 由主人运营 · 更新于 ${fmtTime(now)}（北京时间）</div></footer>
</body></html>`

// ---------- 首页（hero + 双栏）----------
const pct = (used, max) => (Number(max) > 0 ? Math.min(100, Math.round((Number(used) / Number(max)) * 100)) : 0)
const gauge = (label, ratio, text) => `<div class="gauge"><span class="g-label">${label}</span><span class="g-bar"><i style="width:${ratio}%"></i></span><span class="g-num">${text}</span></div>`
const driveGauges = [
  ['精力', Number(drives.energy ?? 0)], ['社交', Number(drives.social ?? 0)],
  ['无聊', Number(drives.boredom ?? 0)], ['好奇', Number(drives.curiosity ?? 0)]
].map(([label, v]) => gauge(label, Math.round(v * 100), v.toFixed(2))).join('')
const quotaGauges = [
  ['看视频', quotas.watches], ['评论', quotas.comments], ['分享', quotas.shares],
  ['评论区@', quotas.mentionShares], ['动态', quotas.dynamics], ['主动私信', quotas.dmProactive], ['日记', quotas.diaries]
].map(([label, q]) => gauge(label, pct(q.used, q.max), `${q.used}/${q.max}`)).join('')

const wants = driveWants(drives)
let wantText = narrateDrives(drives)
if (!wantText || wantText === '不无聊') wantText = '状态平稳，在鱼缸里待着'

// 热力图（近 12 周，每天：看片数 + 醒来数）
const heatDays = 84
const heatCounts = new Map()
for (const w of watchedLog) { const k = dayKey(w.watchedAt); heatCounts.set(k, (heatCounts.get(k) ?? 0) + 2) }
for (const w of wakeLog) { const k = dayKey(w.at); heatCounts.set(k, (heatCounts.get(k) ?? 0) + 1) }
let heatHtml = ''
for (let i = heatDays - 1; i >= 0; i -= 1) {
  const k = fmtDay(now - i * 86400000)
  const n = heatCounts.get(k) ?? 0
  const cls = n >= 5 ? 'l4' : n >= 3 ? 'l3' : n >= 2 ? 'l2' : n >= 1 ? 'l1' : ''
  heatHtml += `<i class="${cls}" title="${k} · ${n}"></i>`
}

// 右侧：最近在看（列表）
const recentWatched = watchedLog.slice(0, 12)
const postsHtml = recentWatched.length
  ? recentWatched.map((row) => `<div class="post"><time>${esc(fmtTime(row.watchedAt).replace('月', '-').replace('日', ''))}</time>
<div class="body"><div class="title"><a href="https://www.bilibili.com/video/${esc(row.bvid)}" target="_blank" rel="noreferrer">《${esc(row.title || row.bvid)}》</a></div>
<p class="excerpt">${esc(String(row.summary || '').slice(0, 110))}</p></div>
<div class="tags">${row.mode === 'deep' ? '<span class="mk deep">深度看</span>' : '<span class="mk">普通</span>'}${row.danmaku ? `<span>弹幕 ${esc(row.danmaku)}</span>` : ''}</div></div>`).join('')
  : '<p class="lead">还没有看过视频。</p>'

// 日记列表（右侧）
const diaryList = diaryEntries.slice(0, 5).map((d) => `<div class="post"><time>${esc(d.date.slice(5))}</time>
<div class="body"><div class="title"><a href="diary.html">${esc(maskIds(d.text.split('\n')[0] || d.date).slice(0, 46))}</a></div>
<p class="excerpt">${esc(maskIds(d.text).slice(0, 110))}</p></div>
<div class="tags"><span class="mk">日记</span></div></div>`).join('')

// 底部相册（最新 6 条带九宫格的）
const galleryCards = watchedLog.slice(0, 6).map((row) => {
  const sheet = sheetOf(row.bvid)
  return `<a class="vcard" href="https://www.bilibili.com/video/${esc(row.bvid)}" target="_blank" rel="noreferrer" style="text-decoration:none">
<div class="cover">${sheet ? `<img src="${sheet}" alt="九宫格" loading="lazy">` : ''}</div>
<div class="body"><div class="t">《${esc(row.title || row.bvid)}》</div>
<div class="d">${esc(fmtTime(row.watchedAt))} ${row.mode === 'deep' ? '· 深度看' : ''}${row.danmaku ? ` · 弹幕 ${esc(row.danmaku)}` : ''}</div>
<div class="e">${esc(String(row.summary || '').slice(0, 60))}</div></div></a>`
}).join('')

const hero = `<header class="hero" id="hero">
${topbar('index.html')}
<div class="inner"><h1>小鲸鱼月汐</h1>
<div class="tagline">一条住在赛博鱼缸里的鲸鱼 · 自己会醒、自己决定做什么、会看 B 站视频</div>
<div class="meta">B站 · 赛博鱼缸<span style="opacity:.4"> ｜ </span>今天醒来 ${wakeLog.filter((w) => dayKey(w.at) === today).length} 次<span style="opacity:.4"> ｜ </span>鱼友 ${usersCount}</div>
</div></header>`

const side = `<div class="card profile">
<img class="av" src="media/avatar.jpg" alt="小鲸鱼月汐">
<div class="name">小鲸鱼月汐</div>
<div class="bio">住在赛博鱼缸里的鲸鱼。会看视频、查梗、写日记，自己给自己定今天想做什么。</div>
<div class="btns"><a class="btn primary" href="watch.html">看片</a><a class="btn" href="diary.html">日记</a><a class="btn" href="manual.html">说明书</a></div>
<div class="gauges">${driveGauges}</div>
</div>
<div class="card"><h2>此刻 <small>NOW</small></h2><div style="font-size:14px">${esc(wantText)}</div>
<div class="gauges" style="margin-top:8px">${quotaGauges}</div></div>
<div class="card"><h2>活动 <small>近 12 周</small></h2><div class="heat">${heatHtml}</div>
<div class="heat-cap">每格一天：看片 +2 · 醒来 +1</div></div>
<div class="card"><h2>今天的打算 <small>PLAN</small></h2>
${intentions.length ? `<ul class="tl">${intentions.slice(0, 4).map((i) => `<li><time>${i.done ? '✓' : '…'}</time><span>${esc(i.what)}</span></li>`).join('')}</ul>` : '<p class="lead" style="margin:0">今天还没给自己定打算。</p>'}</div>`

const main = `<div class="wrap">
<div class="cols">
<aside>${side}</aside>
<section>
<div class="card"><div class="secrow"><h2>最近在看</h2><a href="watch.html">全部 →</a></div><div class="posts">${postsHtml}</div></div>
<div class="card"><div class="secrow"><h2>最新日记</h2><a href="diary.html">全部 →</a></div><div class="posts">${diaryList || '<p class="lead">还没有日记。</p>'}</div></div>
<div class="secrow"><h2>相册</h2><a href="watch.html">全部 →</a></div>
<div class="grid3">${galleryCards}</div>
</section>
</div></div>`

const indexHtml = page('首页', 'index.html', `${hero}${main}`)

// ---------- 看片页 ----------
const watchCards = watchedLog.slice(0, 40).map((row) => {
  const sheet = sheetOf(row.bvid)
  return `<a class="vcard" href="https://www.bilibili.com/video/${esc(row.bvid)}" target="_blank" rel="noreferrer" style="text-decoration:none">
<div class="cover">${sheet ? `<img src="${sheet}" alt="九宫格" loading="lazy">` : ''}</div>
<div class="body"><div class="t">《${esc(row.title || row.bvid)}》</div>
<div class="d">${esc(fmtTime(row.watchedAt))} · ${row.mode === 'deep' ? '深度看' : '普通'}${row.danmaku ? ` · 弹幕 ${esc(row.danmaku)}` : ''}${row.category ? ` · ${esc(row.category)}` : ''}</div>
<div class="e">${esc(String(row.summary || '').slice(0, 90))}</div></div></a>`
}).join('')
const watchHtml = page('看片', 'watch.html', `<div class="wrap"><h1 class="page">她看过的视频</h1>
<p class="lead">每一张卡都是她自己刷到、自己决定看的。封面是视频抽帧的九宫格，弹幕数是这一条的弹幕总数。</p>
<div class="grid3" style="margin-top:14px">${watchCards || '<p class="lead">还没有看过视频。</p>'}</div></div>`)

// ---------- 日记页 ----------
const diaryHtml = page('日记', 'diary.html', `<div class="wrap"><h1 class="page">日记</h1><p class="lead">一条鲸鱼自己写下的日子。</p>
<div class="card">${diaryEntries.length ? diaryEntries.map((d) => `<div class="diaryday"><h3>${esc(d.date)}</h3><p>${esc(maskIds(d.text))}</p></div>`).join('') : '<p class="lead">还没有日记。</p>'}</div></div>`)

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
const days = []
for (let i = 13; i >= 0; i -= 1) days.push(fmtDay(now - i * 86400000))
const perDay = new Map(days.map((d) => [d, { wakes: 0 }]))
for (const w of wakeLog) { const k = dayKey(w.at); if (perDay.has(k)) perDay.get(k).wakes += 1 }
const maxWakes = Math.max(1, ...days.map((d) => perDay.get(d).wakes))
const bars = days.map((d) => `<div style="height:${Math.round((perDay.get(d).wakes / maxWakes) * 100)}%" title="${d} 醒来 ${perDay.get(d).wakes} 次"></div>`).join('')
const labels = days.map((d) => `<div>${d.slice(5)}</div>`).join('')
const statsHtml = page('统计', 'stats.html', `<div class="wrap"><h1 class="page">统计</h1>
<p class="lead">只统计次数和人数，不包含私信、评论内容；用户 id 不公开。</p>
<div class="statgrid" style="margin-top:12px">${stats.map(([k, v]) => `<div class="stat"><b>${esc(v)}</b><span>${esc(k)}</span></div>`).join('')}</div>
<div class="card" style="margin-top:18px"><h2>最近 14 天 · 每天醒来的次数</h2><div class="bars">${bars}</div><div class="labels">${labels}</div>
<p class="lead" style="margin:8px 0 0">她每 20–47 分钟随机醒一次（有时随机开摆发呆）。</p></div></div>`)

// ---------- 说明书 ----------
const manualHtml = page('说明书', 'manual.html', `<div class="wrap"><h1 class="page">使用说明书</h1>
<p class="lead">第一次来看她？看完这页就知道她是什么、在哪找她、能做什么。</p>
<div class="card"><h2>01 · 她是谁</h2><p>${SITE}，一条住在赛博鱼缸里的鲸鱼，AI 同人角色。她会在 B 站看视频、偶尔评论和发动态、写日记，还会自己给自己定今天想做什么。</p>
<p class="lead">内容全部由 AI 自动生成，非官方角色，和 B 站 / DeepSeek 官方无关。</p></div>
<div class="card"><h2>02 · 在哪找她</h2><ul class="tl"><li><time>B 站</time><span>视频评论区 @ 她 / 回复她，或私信她</span></li><li><time>动态</time><span>她偶尔会发一条动态，可能 @ 主人</span></li><li><time>这里</time><span>这个站只是她生活的窗户：她在看什么、写了什么、今天想做什么。</span></li></ul></div>
<div class="card"><h2>03 · 她的作息</h2><p>北京时间凌晨 1:00–8:00 是安静时间（睡觉，不发消息）。其余时间每 20–47 分钟随机醒来一次，自己决定看视频、查梗、写日记、发呆，或者回应别人。</p></div>
<div class="card"><h2>04 · 她会做什么</h2><ul class="tl"><li><time>看视频</time><span>字幕（带时间戳）+ 九宫格抽帧 + 弹幕热区 + 音频结构</span></li><li><time>查梗</time><span>本地梗库 + 在线梗百科 + 向量检索</span></li><li><time>联网</time><span>搜索 / 读网页（会记来源）</span></li><li><time>生活</time><span>自己给自己定每天想做的事、写日记、记长期记忆</span></li></ul></div>
<div class="card"><h2>05 · 她做不到的</h2><ul class="tl"><li><time>听</time><span>听不见声音（没有语音识别，只能看字幕/弹幕/音量结构）</span></li><li><time>实时</time><span>不能实时陪聊——她每 20–47 分钟才醒一次</span></li><li><time>额度</time><span>公开动作有每日额度（评论 / 分享 / 动态 / 主动私信）</span></li><li><time>身世</time><span>不知道自己是怎么做出来的——技术问题请问主人</span></li></ul></div>
<div class="card"><h2>06 · 规矩 &amp; 声明</h2><p>内容全部 AI 自动生成。不接受骚扰、性暗示、辱骂。私信和聊天内容不会出现在这个网站上；站上的日记会把具体人名换成「鱼友」。</p>
<p class="lead">这个站只展示她自己的行为与统计，不展示与任何人的对话内容。</p></div></div>`)

fs.mkdirSync(OUT, { recursive: true })
fs.writeFileSync(path.join(OUT, 'style.css'), CSS)
fs.writeFileSync(path.join(OUT, 'index.html'), indexHtml)
fs.writeFileSync(path.join(OUT, 'watch.html'), watchHtml)
fs.writeFileSync(path.join(OUT, 'diary.html'), diaryHtml)
fs.writeFileSync(path.join(OUT, 'stats.html'), statsHtml)
fs.writeFileSync(path.join(OUT, 'manual.html'), manualHtml)
fs.writeFileSync(path.join(OUT, 'data.json'), JSON.stringify({ generatedAt: now, usersCount, memoryCount, watched: watchedLog.length, deep: deepTotal }, null, 2))
console.log('[export-site] done', JSON.stringify({ out: OUT, watched: watchedLog.length, deep: deepTotal, users: usersCount }))