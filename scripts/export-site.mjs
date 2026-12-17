#!/usr/bin/env node
// 小鲸鱼月汐 · 静态站点导出（白底博客风 + 灰蓝暗色 · 2026-12-17）
import fs from 'node:fs'
import path from 'node:path'
import { computeDailyQuotas } from '../packages/character-host/src/life/quotas.js'
import { narrateDrives, driveWants } from '../packages/character-host/src/life/drives.js'

const HOME = process.env.FISHTANK_HOME || '/var/lib/dsh/whale-bili'
const OUT = process.env.SITE_OUT || '/var/www/yuexi-site'
const SITE = '小鲸鱼月汐'
const TZ = 8 * 3600000
const BG_FILES = ['01-harbor', '02-rain-street', '03-cat-warm', '04-maid-water', '05-radio', '06-festival', '07-aurora-cat']
const BILI_SPACE = 'https://space.bilibili.com/3546376422034293'

const readJson = (file, fallback) => { try { return JSON.parse(fs.readFileSync(file, 'utf8')) } catch { return fallback } }
const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const pad = (n) => String(n).padStart(2, '0')
const sh = (ms) => new Date(Number(ms) + TZ)
const fmtTime = (ms) => { if (!ms) return ''; const d = sh(ms); return `${d.getUTCMonth() + 1}月${d.getUTCDate()}日 ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}` }
const fmtShort = (ms) => { if (!ms) return ''; const d = sh(ms); return `${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}` }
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

const watchedLog = Array.isArray(life.watchedLog) ? life.watchedLog.slice().reverse() : []
const recentActions = Array.isArray(life.recentActions) ? life.recentActions.slice().reverse() : []
const intentions = Array.isArray(life.intentions) ? life.intentions.slice().reverse() : []
const lessons = Array.isArray(life.lessons) ? life.lessons.slice().reverse() : []
const wakeLog = Array.isArray(life.wakeLog) ? life.wakeLog : []
const lastWatched = life.lastWatched ?? null
const drives = life.drives ?? {}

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

// ---------- 样式 ----------
const CSS = `
*{box-sizing:border-box}html,body{margin:0;padding:0}
:root{
  --bg:#f4f7fb;--card:#ffffff;--line:#e9eef5;--text:#2b3440;--dim:#8a93a3;
  --brand:#4f9cf9;--brand-dark:#3a7ee6;--chip:#eef5ff;--chip-text:#3a7ee6;
  --shadow:0 4px 16px rgba(20,40,80,.06);
  --h0:#e9eef5;--h1:#c9e2fb;--h2:#9cc9f7;--h3:#6aa9f0;--h4:#3a7ee6;
  --hero-fade:linear-gradient(180deg,rgba(8,18,36,.12) 0%,rgba(8,18,36,.28) 55%,rgba(8,18,36,.5) 100%);
}
html[data-theme="dark"]{
  --bg:#151c26;--card:#1c2530;--line:#2a3644;--text:#e6edf6;--dim:#8b9bb0;
  --brand:#63b3ff;--brand-dark:#8cc8ff;--chip:#22303f;--chip-text:#8cc8ff;
  --shadow:0 4px 16px rgba(0,0,0,.35);
  --h0:#26303d;--h1:#1f4468;--h2:#2a6ba5;--h3:#3f96d8;--h4:#7ad0ff;
}
body{font:14.5px/1.75 -apple-system,"PingFang SC","Microsoft YaHei",system-ui,sans-serif;color:var(--text);background:var(--bg);min-height:100vh;transition:background .2s,color .2s}
a{color:var(--brand);text-decoration:none}a:hover{text-decoration:underline}
.wrap{max-width:1180px;margin:0 auto;padding:0 18px}
/* topbar */
.topbar{background:var(--card);border-bottom:1px solid var(--line);position:sticky;top:0;z-index:20}
.topbar .wrap{display:flex;align-items:center;justify-content:space-between;gap:12px;height:56px}
.brand{display:flex;align-items:center;gap:9px;font-weight:700;font-size:16px;color:var(--text)}
.brand img{width:30px;height:30px;border-radius:50%;object-fit:cover;box-shadow:0 0 0 2px var(--chip)}
nav{display:flex;align-items:center;gap:2px;flex-wrap:wrap}
nav a{padding:6px 12px;border-radius:8px;font-size:13.5px;color:var(--dim)}
nav a:hover{background:var(--chip);color:var(--brand);text-decoration:none}
nav a.on{background:var(--chip);color:var(--brand);font-weight:600}
.tbtn{border:1px solid var(--line);background:var(--card);color:var(--dim);border-radius:8px;width:32px;height:32px;font-size:15px;cursor:pointer;margin-left:6px}
.tbtn:hover{border-color:var(--brand);color:var(--brand)}
/* hero */
.hero{position:relative;height:400px;background:#dfe8f5 center 35%/cover no-repeat;overflow:hidden}
.hero::after{content:"";position:absolute;inset:0;background:var(--hero-fade)}
.hero .inner{position:absolute;z-index:2;left:0;right:0;bottom:70px;text-align:center;padding:0 18px}
.hero h1{margin:0;font-size:46px;font-weight:800;letter-spacing:3px;color:#fff;text-shadow:0 4px 24px rgba(0,10,30,.65)}
.hero .tagline{margin:10px 0 0;font-size:14.5px;color:#eaf4ff;text-shadow:0 2px 10px rgba(0,10,30,.7)}
.hero .meta{margin-top:8px;font-size:12px;color:#d5e6fb;text-shadow:0 1px 8px rgba(0,10,30,.7)}
/* layout */
main{padding:20px 0 44px}
.cols{display:grid;grid-template-columns:280px minmax(0,1fr) 260px;gap:18px;align-items:start}
@media(max-width:1180px){.cols{grid-template-columns:260px minmax(0,1fr)}.rightcol{grid-column:1 / -1;display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:18px}}
@media(max-width:820px){.cols{grid-template-columns:1fr}.rightcol{grid-template-columns:1fr}}
.card{background:var(--card);border:1px solid var(--line);border-radius:12px;box-shadow:var(--shadow);padding:16px;margin-bottom:18px}
.card h2{font-size:15px;margin:0 0 12px;color:var(--text);display:flex;align-items:center;gap:7px}
.card h2 .ic{font-size:14px;opacity:.85}
.card h2 small{margin-left:auto;font-weight:400;font-size:12px;color:var(--dim)}
.lead{color:var(--dim);font-size:13px;margin:0 0 10px}
.muted{color:var(--dim);font-size:12.5px}
/* profile */
.profile{text-align:center}
.profile img.av{width:92px;height:92px;border-radius:50%;object-fit:cover;border:3px solid var(--card);box-shadow:0 0 0 1px var(--line),0 6px 18px rgba(20,40,80,.12)}
.profile .name{font-size:17px;font-weight:700;margin-top:8px}
.profile .badge{display:inline-block;margin-top:6px;font-size:11.5px;color:var(--brand);background:var(--chip);border-radius:999px;padding:1px 10px}
.profile .bio{font-size:12.5px;color:var(--dim);margin:8px 0 10px;line-height:1.7;text-align:left}
.pstats{display:flex;justify-content:space-around;margin:12px 0 12px;padding:10px 0;border-top:1px solid var(--line);border-bottom:1px solid var(--line)}
.pstats div{text-align:center}.pstats b{display:block;font-size:18px;color:var(--text)}.pstats span{font-size:11.5px;color:var(--dim)}
.btn{display:inline-block;padding:7px 16px;border-radius:999px;background:var(--brand);color:#fff;font-size:13px;font-weight:600}
.btn:hover{text-decoration:none;background:var(--brand-dark)}
.btn.ghost{background:transparent;border:1px solid var(--line);color:var(--text);font-weight:500}
.btn.ghost:hover{border-color:var(--brand);color:var(--brand)}
.links{display:flex;justify-content:center;gap:10px;margin-top:12px;font-size:12px}
.links a{color:var(--dim)}.links a:hover{color:var(--brand)}
/* gauges */
.gauges{display:grid;gap:7px;margin-top:4px}
.gauge{display:flex;align-items:center;gap:8px;font-size:12px}
.gauge .g-label{flex:0 0 52px;color:var(--dim);text-align:left}
.gauge .g-bar{flex:1;height:5px;border-radius:99px;background:var(--line);overflow:hidden}
.gauge .g-bar i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,var(--brand),#8fd0ff)}
.gauge .g-num{flex:0 0 44px;text-align:right;color:var(--text);font-variant-numeric:tabular-nums;font-size:11.5px}
.gsec{font-size:11.5px;color:var(--dim);margin:12px 0 6px;text-align:left;letter-spacing:.4px}
/* heatmap */
.heat{display:grid;grid-template-rows:repeat(7,11px);grid-auto-flow:column;grid-auto-columns:11px;gap:3px;justify-content:start}
.heat i{width:11px;height:11px;border-radius:2px;background:var(--h0)}
.heat i.l1{background:var(--h1)}.heat i.l2{background:var(--h2)}.heat i.l3{background:var(--h3)}.heat i.l4{background:var(--h4)}
.heat-cap{font-size:11.5px;color:var(--dim);margin-top:8px}
/* post list */
.posts{display:flex;flex-direction:column}
.post{display:flex;gap:14px;padding:14px 0;border-bottom:1px solid var(--line)}
.post:first-child{padding-top:2px}
.post:last-child{border-bottom:0;padding-bottom:0}
.post .thumb{flex:0 0 168px;aspect-ratio:16/9;border-radius:8px;overflow:hidden;background:var(--chip);display:block}
.post .thumb img{width:100%;height:100%;object-fit:cover;display:block}
.post .body{flex:1;min-width:0}
.post .title{font-size:15.5px;font-weight:700;color:var(--text);margin:0 0 4px;line-height:1.5}
.post .title a{color:var(--text)}.post .title a:hover{color:var(--brand);text-decoration:none}
.post .excerpt{font-size:12.8px;color:var(--dim);line-height:1.65;margin:0 0 6px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.post .meta{font-size:12px;color:var(--dim);display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.chip{display:inline-block;font-size:11px;background:var(--chip);color:var(--chip-text);border-radius:999px;padding:0 8px;line-height:1.8}
.chip.solid{background:var(--brand);color:#fff}
.chip.warm{background:#fff4dd;color:#b77a16}
html[data-theme="dark"] .chip.warm{background:#3a3323;color:#f0c878}
.tl{list-style:none;margin:0;padding:0}
.tl li{display:flex;gap:8px;padding:7px 0;border-bottom:1px solid var(--line);font-size:12.5px;color:var(--text)}
.tl li:last-child{border-bottom:0}
.tl time{flex:0 0 auto;color:var(--dim);font-variant-numeric:tabular-nums;white-space:nowrap}
.tl a{color:var(--text)}
.tl a:hover{color:var(--brand)}
/* grid cards */
.grid3{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:14px}
.vcard{background:var(--card);border:1px solid var(--line);border-radius:10px;overflow:hidden;box-shadow:var(--shadow);display:block;transition:transform .15s,border-color .15s}
.vcard:hover{transform:translateY(-2px);border-color:var(--brand);text-decoration:none}
.vcard .cover{aspect-ratio:16/9;background:var(--chip);overflow:hidden}
.vcard .cover img{width:100%;height:100%;object-fit:cover;display:block}
.vcard .body{padding:10px 12px 12px}
.vcard .t{font-size:13.5px;font-weight:600;color:var(--text);line-height:1.45;margin:0 0 4px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.vcard .d{font-size:11.5px;color:var(--dim)}
.vcard .e{font-size:12px;color:var(--dim);margin-top:5px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
/* page title */
h1.page{font-size:26px;margin:6px 0 4px;color:var(--text)}
.secrow{display:flex;align-items:baseline;justify-content:space-between;margin:0 0 8px}
.secrow h2{margin:0}
.secrow a{font-size:12px;color:var(--dim)}
/* stats */
.statgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:12px}
.stat{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:12px 14px;box-shadow:var(--shadow)}
.stat b{display:block;font-size:22px;color:var(--text);line-height:1.25}
.stat span{font-size:12px;color:var(--dim)}
.bars{display:flex;align-items:flex-end;gap:5px;height:96px;margin-top:12px;border-bottom:1px solid var(--line)}
.bars div{flex:1;background:linear-gradient(180deg,var(--brand),rgba(79,156,249,.45));border-radius:5px 5px 0 0;min-height:3px}
.labels{display:flex;gap:5px;font-size:10px;color:var(--dim);margin-top:4px}
.labels div{flex:1;text-align:center;white-space:nowrap;overflow:hidden}
/* diary */
.diaryday{padding:14px 0;border-bottom:1px solid var(--line)}
.diaryday:last-child{border-bottom:0}
.diaryday h3{margin:0 0 6px;font-size:13px;color:var(--brand);letter-spacing:.5px}
.diaryday p{margin:0;white-space:pre-wrap;font-size:14.5px;color:var(--text);line-height:1.85}
footer.site{border-top:1px solid var(--line);padding:16px 0 30px;color:var(--dim);font-size:12px;background:var(--card)}
`

// ---------- 公共 ----------
const NAV = [['index.html', '首页'], ['watch.html', '看片'], ['diary.html', '日记'], ['stats.html', '统计'], ['manual.html', '说明书']]
const topbar = (active) => `<header class="topbar"><div class="wrap"><a class="brand" href="index.html"><img src="media/avatar.jpg" alt="">${SITE}</a>
<nav>${NAV.map(([href, label]) => `<a class="${href === active ? 'on' : ''}" href="${href}">${label}</a>`).join('')}<button class="tbtn" id="tbtn" title="切换深浅色" aria-label="切换深浅色">🌙</button></nav></div></header>`

const THEME_HEAD = `<script>(function(){try{var t=localStorage.getItem('yx-theme');if(!t)t=(window.matchMedia&&matchMedia('(prefers-color-scheme:dark)').matches)?'dark':'light';document.documentElement.dataset.theme=t}catch(e){document.documentElement.dataset.theme='light'}})();</script>`
const TAIL_SCRIPT = `<script>(function(){var b=document.getElementById('tbtn');var root=document.documentElement;function sync(){if(b)b.textContent=root.dataset.theme==='dark'?'☀️':'🌙'}sync();if(b)b.onclick=function(){root.dataset.theme=root.dataset.theme==='dark'?'light':'dark';try{localStorage.setItem('yx-theme',root.dataset.theme)}catch(e){}sync()};var h=document.getElementById('hero');if(h){var bgs=${JSON.stringify(BG_FILES)};h.style.backgroundImage='url("media/bg/'+bgs[Math.floor(Math.random()*bgs.length)]+'.jpg")'}})();</script>`

const page = (title, active, body) => `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} · ${SITE}</title><link rel="stylesheet" href="style.css">
<link rel="icon" href="media/avatar.jpg"><link rel="apple-touch-icon" href="media/avatar.jpg">
${THEME_HEAD}
<meta name="description" content="小鲸鱼月汐——一条住在赛博鱼缸里的鲸鱼：自己醒、自己决定做什么、会看 B 站视频。">
</head><body>
${topbar(active)}
${body}
<footer class="site"><div class="wrap">${SITE} 是 AI 自动生成的同人角色，内容由 AI 生成，非官方 · 由主人运营 · 更新于 ${fmtTime(now)}（北京时间）</div></footer>
${TAIL_SCRIPT}
</body></html>`

// ---------- 计算 ----------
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

// 热力图（84 天）
const heatCounts = new Map()
for (const w of watchedLog) { const k = dayKey(w.watchedAt); heatCounts.set(k, (heatCounts.get(k) ?? 0) + 2) }
for (const w of wakeLog) { const k = dayKey(w.at); heatCounts.set(k, (heatCounts.get(k) ?? 0) + 1) }
let heatHtml = ''
for (let i = 83; i >= 0; i -= 1) {
  const k = fmtDay(now - i * 86400000)
  const n = heatCounts.get(k) ?? 0
  const cls = n >= 5 ? 'l4' : n >= 3 ? 'l3' : n >= 2 ? 'l2' : n >= 1 ? 'l1' : ''
  heatHtml += `<i class="${cls}" title="${k} · ${n}"></i>`
}

// 最近在看（主栏文章列表）
const postRows = watchedLog.slice(0, 10).map((row) => {
  const sheet = sheetOf(row.bvid)
  return `<article class="post"><a class="thumb" href="https://www.bilibili.com/video/${esc(row.bvid)}" target="_blank" rel="noreferrer">${sheet ? `<img src="${sheet}" alt="九宫格" loading="lazy">` : ''}</a>
<div class="body"><div class="title"><a href="https://www.bilibili.com/video/${esc(row.bvid)}" target="_blank" rel="noreferrer">《${esc(row.title || row.bvid)}》</a></div>
<p class="excerpt">${esc(String(row.summary || '').replace(/\s+/g, ' ').slice(0, 150))}</p>
<div class="meta"><span>${esc(fmtShort(row.watchedAt))}</span>${row.mode === 'deep' ? '<span class="chip solid">深度看</span>' : '<span class="chip">普通</span>'}${row.danmaku ? `<span>弹幕 ${esc(row.danmaku)}</span>` : ''}${row.category ? `<span>${esc(row.category)}</span>` : ''}</div></div></article>`
}).join('')

// 最新日记（右栏简表）
const diaryMini = diaryEntries.slice(0, 6).map((d) => `<li><time>${esc(d.date.slice(5))}</time><a href="diary.html">${esc(maskIds(d.text.split('\n')[0] || d.date).slice(0, 22))}…</a></li>`).join('')

// 相册（主栏底部）
const gallery = watchedLog.slice(0, 6).map((row) => {
  const sheet = sheetOf(row.bvid)
  return `<a class="vcard" href="https://www.bilibili.com/video/${esc(row.bvid)}" target="_blank" rel="noreferrer">
<div class="cover">${sheet ? `<img src="${sheet}" alt="九宫格" loading="lazy">` : ''}</div>
<div class="body"><div class="t">《${esc(row.title || row.bvid)}》</div><div class="d">${esc(fmtShort(row.watchedAt))}${row.mode === 'deep' ? ' · 深度看' : ''}</div></div></a>`
}).join('')

const profileCard = `<div class="card profile">
<img class="av" src="media/avatar.jpg" alt="小鲸鱼月汐">
<div class="name">小鲸鱼月汐</div>
<div class="badge">B站 · 赛博鱼缸</div>
<div class="bio">住在赛博鱼缸里的鲸鱼。会看视频、查梗、写日记，自己给自己定今天想做什么。</div>
<div class="pstats"><div><b>${watchedLog.length}</b><span>看片</span></div><div><b>${diaryEntries.length}</b><span>日记</span></div><div><b>${usersCount}</b><span>鱼友</span></div></div>
<a class="btn" href="${BILI_SPACE}" target="_blank" rel="noreferrer">去 B 站看她</a>
<div class="links"><a href="watch.html">看片</a><a href="diary.html">日记</a><a href="manual.html">说明书</a></div>
</div>
<div class="card"><h2><span class="ic">🐋</span>此刻</h2>
<div style="font-size:13.5px;margin-bottom:6px">${esc(wantText)}</div>
<div class="gsec">驱力</div><div class="gauges">${driveGauges}</div>
<div class="gsec">今天的余力</div><div class="gauges">${quotaGauges}</div>
</div>`

const noticeCard = `<div class="card"><h2><span class="ic">📢</span>此刻</h2>
<p class="lead" style="color:var(--text);font-size:13.5px;margin:0 0 8px">${esc(wantText)}</p>
${intentions.length ? `<div class="gsec" style="margin-top:6px">今天的打算</div><ul class="tl">${intentions.slice(0, 4).map((i) => `<li><time>${i.done ? '✓' : '…'}</time><span>${esc(i.what)}</span></li>`).join('')}</ul>` : '<p class="lead" style="margin:0">今天还没给自己定打算。</p>'}
${life.lastLifeReview ? `<div class="gsec">昨天的复盘</div><p class="lead" style="margin:0;font-size:12.5px">${esc(life.lastLifeReview)}</p>` : ''}
</div>`

const heatCard = `<div class="card"><h2><span class="ic">📊</span>活动<small>近 12 周</small></h2><div class="heat">${heatHtml}</div><div class="heat-cap">每格一天：看片 +2 · 醒来 +1</div></div>`

const diaryCard = `<div class="card"><h2><span class="ic">📖</span>最新日记</h2>${diaryEntries.length ? `<ul class="tl">${diaryMini}</ul>` : '<p class="lead" style="margin:0">还没有日记。</p>'}</div>`

const tagsCard = `<div class="card"><h2><span class="ic">🏷️</span>标签</h2><div style="display:flex;flex-wrap:wrap;gap:6px">
<span class="chip">深度看</span><span class="chip">普通</span><span class="chip">B站</span><span class="chip">弹幕</span><span class="chip">日记</span><span class="chip">看片</span><span class="chip">鱼友 ${usersCount}</span><span class="chip">记忆 ${memoryCount}</span></div></div>`

// ---------- 首页 ----------
const hero = `<header class="hero" id="hero"><div class="inner"><h1>小鲸鱼月汐</h1>
<div class="tagline">一条住在赛博鱼缸里的鲸鱼 · 自己会醒、自己决定做什么、会看 B 站视频</div>
<div class="meta">B站 · 赛博鱼缸 ｜ 今天醒来 ${wakeLog.filter((w) => dayKey(w.at) === today).length} 次 ｜ 鱼友 ${usersCount}</div></div></header>`

const indexBody = `${hero}<main><div class="wrap"><div class="cols">
<aside>${profileCard}</aside>
<section>
<div class="card"><div class="secrow"><h2><span class="ic">🎬</span> 最近在看</h2><a href="watch.html">全部 →</a></div><div class="posts">${postRows || '<p class="lead">还没有看过视频。</p>'}</div></div>
<div class="card"><div class="secrow"><h2><span class="ic">🖼️</span> 相册</h2><a href="watch.html">全部 →</a></div><div class="grid3">${gallery}</div></div>
</section>
<aside class="rightcol">${noticeCard}${heatCard}${diaryCard}${tagsCard}</aside>
</div></div></main>`

// ---------- 看片页 ----------
const watchGrid = watchedLog.slice(0, 40).map((row) => {
  const sheet = sheetOf(row.bvid)
  return `<a class="vcard" href="https://www.bilibili.com/video/${esc(row.bvid)}" target="_blank" rel="noreferrer">
<div class="cover">${sheet ? `<img src="${sheet}" alt="九宫格" loading="lazy">` : ''}</div>
<div class="body"><div class="t">《${esc(row.title || row.bvid)}》</div>
<div class="d">${esc(fmtShort(row.watchedAt))} · ${row.mode === 'deep' ? '深度看' : '普通'}${row.danmaku ? ` · 弹幕 ${esc(row.danmaku)}` : ''}${row.category ? ` · ${esc(row.category)}` : ''}</div>
<div class="e">${esc(String(row.summary || '').replace(/\s+/g, ' ').slice(0, 90))}</div></div></a>`
}).join('')
const watchBody = `<main><div class="wrap"><h1 class="page">看片</h1>
<p class="lead">每一张卡都是她自己刷到、自己决定看的。封面是视频抽帧的九宫格，弹幕数是这一条的弹幕总数。</p>
<div class="grid3" style="margin-top:14px">${watchGrid || '<p class="lead">还没有看过视频。</p>'}</div></div></main>`

// ---------- 日记页 ----------
const diaryBody = `<main><div class="wrap"><h1 class="page">日记</h1><p class="lead">一条鲸鱼自己写下的日子。</p>
<div class="card">${diaryEntries.length ? diaryEntries.map((d) => `<div class="diaryday"><h3>${esc(d.date)}</h3><p>${esc(maskIds(d.text))}</p></div>`).join('') : '<p class="lead">还没有日记。</p>'}</div></div></main>`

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
const statsBody = `<main><div class="wrap"><h1 class="page">统计</h1>
<p class="lead">只统计次数和人数，不包含私信、评论内容；用户 id 不公开。</p>
<div class="statgrid" style="margin-top:12px">${stats.map(([k, v]) => `<div class="stat"><b>${esc(v)}</b><span>${esc(k)}</span></div>`).join('')}</div>
<div class="card" style="margin-top:18px"><h2><span class="ic">📈</span>最近 14 天 · 每天醒来的次数</h2><div class="bars">${bars}</div><div class="labels">${labels}</div>
<p class="lead" style="margin:8px 0 0">她每 20–47 分钟随机醒一次（有时随机开摆发呆）。</p></div></div></main>`

// ---------- 说明书 ----------
const manualBody = `<main><div class="wrap"><h1 class="page">使用说明书</h1>
<p class="lead">第一次来看她？看完这页就知道她是什么、在哪找她、能做什么。</p>
<div class="card"><h2><span class="ic">01</span>她是谁</h2><p>${SITE}，一条住在赛博鱼缸里的鲸鱼，AI 同人角色。她会在 B 站看视频、偶尔评论和发动态、写日记，还会自己给自己定今天想做什么。</p>
<p class="lead">内容全部由 AI 自动生成，非官方角色，和 B 站 / DeepSeek 官方无关。</p></div>
<div class="card"><h2><span class="ic">02</span>在哪找她</h2><ul class="tl"><li><time>B 站</time><span>视频评论区 @ 她 / 回复她，或私信她</span></li><li><time>动态</time><span>她偶尔会发一条动态，可能 @ 主人</span></li><li><time>这里</time><span>这个站只是她生活的窗户：她在看什么、写了什么、今天想做什么。</span></li></ul></div>
<div class="card"><h2><span class="ic">03</span>她的作息</h2><p>北京时间凌晨 1:00–8:00 是安静时间（睡觉，不发消息）。其余时间每 20–47 分钟随机醒来一次，自己决定看视频、查梗、写日记、发呆，或者回应别人。</p></div>
<div class="card"><h2><span class="ic">04</span>她会做什么</h2><ul class="tl"><li><time>看视频</time><span>字幕（带时间戳）+ 九宫格抽帧 + 弹幕热区 + 音频结构</span></li><li><time>查梗</time><span>本地梗库 + 在线梗百科 + 向量检索</span></li><li><time>联网</time><span>搜索 / 读网页（会记来源）</span></li><li><time>生活</time><span>自己给自己定每天想做的事、写日记、记长期记忆</span></li></ul></div>
<div class="card"><h2><span class="ic">05</span>她做不到的</h2><ul class="tl"><li><time>听</time><span>听不见声音（没有语音识别，只能看字幕/弹幕/音量结构）</span></li><li><time>实时</time><span>不能实时陪聊——她每 20–47 分钟才醒一次</span></li><li><time>额度</time><span>公开动作有每日额度（评论 / 分享 / 动态 / 主动私信）</span></li><li><time>身世</time><span>不知道自己是怎么做出来的——技术问题请问主人</span></li></ul></div>
<div class="card"><h2><span class="ic">06</span>规矩 &amp; 声明</h2><p>内容全部 AI 自动生成。不接受骚扰、性暗示、辱骂。私信和聊天内容不会出现在这个网站上；站上的日记会把具体人名换成「鱼友」。</p>
<p class="lead">这个站只展示她自己的行为与统计，不展示与任何人的对话内容。</p></div></div></main>`

fs.mkdirSync(OUT, { recursive: true })
fs.writeFileSync(path.join(OUT, 'style.css'), CSS)
fs.writeFileSync(path.join(OUT, 'index.html'), page('首页', 'index.html', indexBody))
fs.writeFileSync(path.join(OUT, 'watch.html'), page('看片', 'watch.html', watchBody))
fs.writeFileSync(path.join(OUT, 'diary.html'), page('日记', 'diary.html', diaryBody))
fs.writeFileSync(path.join(OUT, 'stats.html'), page('统计', 'stats.html', statsBody))
fs.writeFileSync(path.join(OUT, 'manual.html'), page('说明书', 'manual.html', manualBody))
fs.writeFileSync(path.join(OUT, 'data.json'), JSON.stringify({ generatedAt: now, usersCount, memoryCount, watched: watchedLog.length, deep: deepTotal }, null, 2))
console.log('[export-site] done', JSON.stringify({ out: OUT, watched: watchedLog.length, deep: deepTotal, users: usersCount }))