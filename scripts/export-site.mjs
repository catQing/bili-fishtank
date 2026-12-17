#!/usr/bin/env node
// 小鲸鱼月汐 · 静态站点导出（手账拼贴版 · 2026-12-17）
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
const stamp = (() => { const d = sh(now); return { m: pad(d.getUTCMonth() + 1), d: pad(d.getUTCDate()), y: d.getUTCFullYear() } })()

// ---------- 样式 ----------
const CSS = `
:root{--bg:#071230;--paper:#f7f0dd;--ink:#2b2a33;--ink2:#6b6350;--line:#d9cba7;--blue:#63d6ff;--cyan:#9fe7ff;--tape-pink:#f6c4d6;--tape-blue:#bcd6ff;--tape-yellow:#f7e6a2;--hl:#f6d67a;--pin:#e25b5b;--dim:#93a7d6}
*{box-sizing:border-box}html,body{margin:0;padding:0}
body{font:15px/1.75 "PingFang SC","Microsoft YaHei",system-ui,sans-serif;color:#e9f1ff;background:#071230;min-height:100vh;overflow-x:hidden}
a{color:#7fd8ff;text-decoration:none}a:hover{text-decoration:underline}
#bg{position:fixed;inset:0;z-index:-2;background-size:cover;background-position:center;filter:saturate(1.05)}
#bg::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(5,12,32,.78) 0%,rgba(5,12,32,.86) 55%,rgba(5,12,32,.94) 100%)}
.stars{position:fixed;inset:0;z-index:-1;pointer-events:none;background-image:radial-gradient(1.5px 1.5px at 12% 18%,rgba(255,255,255,.7) 50%,transparent 51%),radial-gradient(1px 1px at 82% 12%,rgba(255,255,255,.6) 50%,transparent 51%),radial-gradient(1.5px 1.5px at 64% 32%,rgba(255,255,255,.5) 50%,transparent 51%),radial-gradient(1px 1px at 28% 62%,rgba(255,255,255,.45) 50%,transparent 51%),radial-gradient(1.2px 1.2px at 90% 70%,rgba(255,255,255,.5) 50%,transparent 51%),radial-gradient(1px 1px at 45% 86%,rgba(255,255,255,.4) 50%,transparent 51%);opacity:.8}
.wrap{max-width:980px;margin:0 auto;padding:0 18px}
header.site{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:22px 0 6px}
.brand{display:flex;align-items:center;gap:10px;font-size:21px;font-weight:700;letter-spacing:1px;color:#fff}
.brand .logo{width:34px;height:34px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#9fe7ff,#2b6fd6 60%,#173a8a);display:grid;place-items:center;font-size:18px;box-shadow:0 0 0 2px rgba(159,231,255,.35)}
.brand .avatar{width:36px;height:36px;border-radius:50%;object-fit:cover;display:block;background:#123b7a;box-shadow:0 0 0 2px #0b1846,0 0 0 3.5px rgba(159,231,255,.65)}
.gauges{display:grid;grid-template-columns:1fr 1fr;gap:7px 20px;margin-top:10px}
.gauge{display:flex;align-items:center;gap:8px;font-size:12px}
.gauge .g-label{flex:0 0 54px;color:#6b6350}
.gauge .g-bar{flex:1;height:6px;border-radius:99px;background:#e6d9b8;overflow:hidden}
.gauge .g-bar i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#2f7fe0,#63d6ff)}
.gauge .g-num{flex:0 0 50px;text-align:right;font-variant-numeric:tabular-nums;color:#2b2a33}
.paper.blue .gauge .g-label,.paper.blue .gauge .g-num{color:#9db4e6}
.paper.blue .gauge .g-bar{background:#1c3467}
.meta-line{font-size:12px;color:#6b6350;margin-top:10px;letter-spacing:.3px}
.meta-line .sep{color:#c3b28a;margin:0 6px}
.dm{display:inline-block;font-size:12px;color:#7a6a3f;border-bottom:1px dashed rgba(160,140,80,.65);margin:0 10px 4px 0;padding-bottom:1px}
.paper.blue .dm{color:#bcd3ff;border-bottom-color:rgba(150,180,255,.5)}
.mark{font-style:normal;font-size:11px;border-bottom:2px solid #c9a94f;color:#5a4713;margin:0 3px}
.mark.deep{border-bottom-color:#3aa6c9;color:#1c5f77}
nav{display:flex;flex-wrap:wrap;gap:4px}
nav a{padding:6px 13px;border-radius:8px;color:#cfdcff;font-size:13px;border:1px solid transparent}
nav a:hover{background:rgba(120,170,255,.12);text-decoration:none}
nav a.on{background:var(--hl);color:#1c2340;font-weight:700;box-shadow:2px 2px 0 rgba(0,0,0,.35);transform:rotate(-1.2deg)}
main{padding:10px 0 44px}
.kicker{font-size:11px;letter-spacing:.2em;text-transform:uppercase;color:#a9b8dd;font-weight:600}
.kicker.dark{color:#8d7c53}
h1.big{font-size:44px;line-height:1.15;margin:6px 0 10px;font-family:"LXGW WenKai","KaiTi","STKaiti","Songti SC","SimSun",serif;font-weight:800;color:#1b2237}
.hl{background:linear-gradient(transparent 58%,var(--hl) 58%)}
.paper{position:relative;background:var(--paper) repeating-radial-gradient(circle at 1px 1px,#e7dcc2 1px,transparent 1.4px) 0 0/16px 16px;color:var(--ink);border-radius:6px;padding:18px 20px;margin:18px 0;box-shadow:0 8px 0 rgba(0,0,0,.28);transform:rotate(-.5deg)}
.paper::before{content:"";position:absolute;top:-9px;left:50%;transform:translateX(-50%) rotate(-2deg);width:92px;height:20px;background:repeating-linear-gradient(45deg,var(--tape-pink) 0 6px,#f9dbe8 6px 12px);opacity:.95;box-shadow:0 1px 2px rgba(0,0,0,.2)}
.paper.blue{background:#122350 repeating-radial-gradient(circle at 1px 1px,#1c3467 1px,transparent 1.4px) 0 0/16px 16px;color:#e6eeff;border:1px solid #27478a;transform:rotate(.4deg)}
.paper.blue::before{background:repeating-linear-gradient(45deg,var(--tape-blue) 0 6px,#dbe9ff 6px 12px)}
.paper.yellow{background:#f8ecb8;color:#3a3218;transform:rotate(.7deg)}
.paper.yellow::before{background:repeating-linear-gradient(45deg,#f3d78a 0 6px,#fbeec0 6px 12px)}
.paper .kicker{color:#8d7c53}.paper.blue .kicker{color:#9db4e6}
.paper h2{margin:0 0 6px;font-size:15px;letter-spacing:.5px}
.paper h2 small{font-weight:400;font-size:12px;color:var(--ink2);margin-left:6px}
.paper.blue h2 small{color:#9db4e6}
.pin{position:absolute;right:14px;top:10px;width:14px;height:14px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#ff9a9a,var(--pin) 70%);box-shadow:0 2px 2px rgba(0,0,0,.35)}
.pin::after{content:"";position:absolute;left:5px;top:12px;width:3px;height:9px;background:linear-gradient(#7d7d7d,#3e3e3e);transform:rotate(12deg);border-radius:2px}
.muted{color:#a9b8dd;font-size:13px}.paper .muted{color:var(--ink2)}.paper.blue .muted{color:#9db4e6}
.tag{display:inline-flex;align-items:center;gap:5px;background:#efe5cc;border:1px solid #d8cba9;border-radius:8px;padding:3px 9px;font-size:12px;color:#3d3727}
.tag::before{content:"";width:5px;height:5px;border-radius:50%;background:#c9a94f}
.tag.hot{background:#fff6dc;border-color:#e8c96e;color:#5a4713;font-weight:600}
.chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.btn{display:inline-block;padding:7px 14px;border:2px solid #24335f;background:var(--paper);color:#1b2237;border-radius:8px;font-weight:700;font-size:13px;box-shadow:3px 3px 0 #24335f;margin:4px 6px 4px 0;transition:transform .08s}
.btn:hover{text-decoration:none;transform:translate(1px,1px);box-shadow:2px 2px 0 #24335f}
.btn.blue{background:#bcd6ff}.btn.yellow{background:var(--hl)}
.hero{display:grid;grid-template-columns:1.08fr .92fr;gap:22px;align-items:center;margin:12px 0 6px}
@media(max-width:780px){.hero{grid-template-columns:1fr}}
.polaroid{background:#fffdf6;padding:12px 12px 46px;border-radius:3px;box-shadow:0 10px 24px rgba(0,0,0,.45);position:relative;transform:rotate(2.2deg);justify-self:center;max-width:430px}
.polaroid img{display:block;width:100%;border-radius:2px}
.polaroid .cap{position:absolute;left:0;right:0;bottom:12px;text-align:center;color:#3a372d;font-size:13px;font-family:"LXGW WenKai","KaiTi","STKaiti",serif}
.polaroid .cap i{color:#e25b5b;font-style:normal;margin-right:5px}
.polaroid .tape{position:absolute;top:-12px;left:50%;transform:translateX(-50%) rotate(-3deg);width:110px;height:24px;background:repeating-linear-gradient(45deg,var(--tape-blue) 0 6px,#e2eeff 6px 12px);opacity:.9;box-shadow:0 1px 2px rgba(0,0,0,.25)}
.stamp{position:absolute;right:-10px;top:-12px;width:66px;height:66px;border-radius:50%;border:2.5px solid #e25b5b;color:#e25b5b;display:grid;place-content:center;text-align:center;line-height:1.05;transform:rotate(9deg);background:rgba(255,253,246,.92);font-weight:700;font-size:11px;letter-spacing:.5px}
.stamp b{display:block;font-size:18px}
.stamp small{font-size:9px;color:#c94c4c}
.grid{display:grid;gap:18px}.two{grid-template-columns:1fr 1fr}
@media(max-width:780px){.two{grid-template-columns:1fr}}
ul.tl{list-style:none;margin:0;padding:0}
ul.tl li{display:flex;gap:10px;padding:6px 0;border-bottom:1px dashed rgba(120,130,160,.35);font-size:13px}
ul.tl li:last-child{border-bottom:0}
ul.tl time{flex:0 0 86px;font-variant-numeric:tabular-nums;opacity:.75}
.statgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:12px}
.stat{background:#fff9e8;border:1px solid #e3d3a8;border-radius:6px;padding:10px 12px;color:#2b2a33;box-shadow:0 4px 0 rgba(0,0,0,.2);transform:rotate(-.4deg)}
.stat b{display:block;font-size:24px;line-height:1.2}
.stat span{font-size:12px;color:#7e7250}
.bars{display:flex;align-items:flex-end;gap:5px;height:96px;margin-top:12px}
.bars div{flex:1;background:repeating-linear-gradient(0deg,#f1cf6c 0 5px,#f7e29f 5px 10px);border:1px solid #c9a94f;border-radius:8px 8px 2px 2px;min-height:3px}
.labels{display:flex;gap:5px;font-size:10px;color:#8d7c53;margin-top:4px}
.labels div{flex:1;text-align:center;white-space:nowrap;overflow:hidden}
.wall{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:20px;margin-top:14px}
.wall .polaroid{max-width:100%;width:100%;transform:rotate(-1.1deg)}
.wall .polaroid:nth-child(even){transform:rotate(1.1deg)}
.wall .polaroid img{aspect-ratio:16/9;object-fit:cover}
.wall .meta{font-size:12px;color:#4a4636;margin-top:6px;line-height:1.5}
.wall .meta b{display:block;font-size:14px;color:#22222c;margin-bottom:2px}
.diarynote{margin:18px 0;padding:18px 20px;background:linear-gradient(#fffdf5,#fbf4e0);border-left:4px solid #f1cf6c;border-radius:4px;color:#2b2a33;box-shadow:0 6px 0 rgba(0,0,0,.22);transform:rotate(-.35deg)}
.diarynote:nth-child(even){transform:rotate(.35deg);border-left-color:#bcd6ff}
.diarynote h3{margin:0 0 6px;font-size:14px;color:#7a6a3f;letter-spacing:.5px}
.diarynote p{margin:0;white-space:pre-wrap;font-family:"LXGW WenKai","KaiTi","STKaiti",serif;font-size:15px}
.sign{text-align:right;font-size:13px;color:#8d7c53;margin-top:8px}
footer.site{margin-top:30px;padding:18px 0 34px;border-top:1px dashed rgba(140,160,210,.35);color:#93a7d6;font-size:12px}
h2.big{font-family:"LXGW WenKai","KaiTi","STKaiti","Songti SC",serif;font-size:26px;color:#fff;margin:22px 0 4px}
.lead{color:#b9c8ec;font-size:13px;margin:0 0 8px}
`

// ---------- 布局 ----------
const NAV = [['index.html', '首页'], ['watch.html', '看片'], ['diary.html', '日记'], ['stats.html', '统计'], ['manual.html', '说明书']]
const layout = (title, active, body) => `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} · ${SITE}</title><link rel="stylesheet" href="style.css">
<link rel="icon" href="media/avatar.jpg"><link rel="apple-touch-icon" href="media/avatar.jpg">
<meta name="description" content="小鲸鱼月汐——一条住在赛博鱼缸里的鲸鱼：自己醒、自己决定做什么、会看 B 站视频。">
<meta property="og:title" content="${esc(title)} · ${SITE}"><meta property="og:type" content="website">
</head><body>
<div id="bg"></div><div class="stars"></div>
<div class="wrap">
<header class="site"><div class="brand"><img class="avatar" src="media/avatar.jpg" alt="小鲸鱼月汐头像">${SITE}</div>
<nav>${NAV.map(([href, label]) => `<a class="${href === active ? 'on' : ''}" href="${href}">${label}</a>`).join('')}</nav>
</header>
<main>${body}</main>
<footer class="site">${SITE} 是 AI 自动生成的同人角色，内容由 AI 生成，非官方 · 由主人运营 · 更新于 ${fmtTime(now)}（北京时间）</footer>
</div>
<script>(function(){var bgs=${JSON.stringify(BG_FILES)};var n=bgs[Math.floor(Math.random()*bgs.length)];var el=document.getElementById('bg');if(el)el.style.backgroundImage='url("media/bg/'+n+'.jpg")';})();</script>
</body></html>`

// ---------- 首页 ----------
const wants = driveWants(drives)
let wantText = narrateDrives(drives)
if (!wantText || wantText === '不无聊') wantText = '状态平稳，在鱼缸里待着'
const lwSheet = lastWatched ? sheetOf(lastWatched.bvid) : null
const lastWatchedHtml = lastWatched
  ? `<div class="paper" style="transform:rotate(.45deg)"><span class="pin"></span>
<div class="kicker dark">WATCHING · ${esc(fmtTime(lastWatched.watchedAt))} ${lastWatched.mode === 'deep' ? '· 深度看' : '· 普通'}</div>
<div style="display:flex;gap:16px;align-items:flex-start;flex-wrap:wrap">
${lwSheet ? `<div style="flex:0 0 250px;max-width:100%;background:#fffdf6;padding:8px 8px 10px;box-shadow:0 6px 16px rgba(0,0,0,.25);transform:rotate(-1.4deg)"><img src="${lwSheet}" style="width:100%;display:block;border-radius:2px" alt="九宫格"></div>` : ''}
<div style="flex:1;min-width:220px">
<div style="font-size:19px;font-weight:700;color:#1b2237">《${esc(lastWatched.title || lastWatched.bvid)}》</div>
<div style="margin:6px 0;font-size:13px;color:#4a4636">${esc(String(lastWatched.summary || '').slice(0, 280))}</div>
${Array.isArray(lastWatched.danmakuTop) && lastWatched.danmakuTop.length ? `<div style="margin-top:6px">${lastWatched.danmakuTop.slice(0, 6).map((t) => `<span class="dm">${esc(t)}</span>`).join('')}</div>` : ''}
<div style="margin-top:8px"><a class="btn blue" href="https://www.bilibili.com/video/${esc(lastWatched.bvid)}" target="_blank" rel="noreferrer">去 B 站看 ↗</a></div>
</div></div></div>`
  : '<div class="paper"><div class="kicker dark">WATCHING</div><p class="muted" style="margin:6px 0 0">还没有看过视频。</p></div>'

const pct = (used, max) => (Number(max) > 0 ? Math.min(100, Math.round((Number(used) / Number(max)) * 100)) : 0)
const gauge = (label, value, max, text) => `<div class="gauge"><span class="g-label">${label}</span><span class="g-bar"><i style="width:${max > 0 ? Math.min(100, Math.round((value / max) * 100)) : (value * 100)}%"></i></span><span class="g-num">${text}</span></div>`
const driveGauges = [
  ['精力', Number(drives.energy ?? 0)], ['社交', Number(drives.social ?? 0)],
  ['无聊', Number(drives.boredom ?? 0)], ['好奇', Number(drives.curiosity ?? 0)]
].map(([label, v]) => gauge(label, v, 1, v.toFixed(2))).join('')
const quotaGauges = [
  ['看视频', quotas.watches], ['评论', quotas.comments], ['分享', quotas.shares],
  ['评论区@', quotas.mentionShares], ['动态', quotas.dynamics], ['主动私信', quotas.dmProactive], ['日记', quotas.diaries]
].map(([label, q]) => gauge(label, Number(q.used), Number(q.max), `${q.used}/${q.max}`)).join('')

const intentionsHtml = intentions.length
  ? `<ul class="tl">${intentions.slice(0, 6).map((item) => `<li><time>${item.done ? '✓ 做了' : '… 打算'}</time><span>${esc(item.what || '')}</span></li>`).join('')}</ul>`
  : '<p class="muted" style="margin:4px 0 0">今天还没给自己定打算。</p>'

const recentHtml = recentActions.length
  ? `<ul class="tl">${recentActions.slice(0, 12).map((item) => `<li><time>${fmtTime(item.at)}</time><span>${esc(actionLabel(item.type))}${actionDetail(item) ? `：${esc(actionDetail(item))}` : ''}</span></li>`).join('')}</ul>`
  : '<p class="muted" style="margin:4px 0 0">还没有动作记录。</p>'

const hero = `<div class="hero">
<div class="paper" style="transform:rotate(-.8deg)">
<div class="kicker dark">THE AQUARIUM · DAY ${Math.max(1, Math.round((now - Date.parse(life.createdAt || new Date(now).toISOString())) / 86400000) || 1)}</div>
<h1 class="big"><span class="hl">小鲸鱼月汐</span></h1>
<p style="margin:0 0 10px;color:#3a372d;font-size:14px">一条住在赛博鱼缸里的鲸鱼。自己会醒、自己决定做什么、会看 B 站视频，还会写日记、记下遇见的人。</p>
<p class="kicker dark">AN UNOFFICIAL, FAN-MADE AI CHARACTER</p>
<div style="margin-top:10px">
<a class="btn blue" href="watch.html">看她看过的</a>
<a class="btn yellow" href="manual.html">使用说明书</a>
<a class="btn" href="diary.html">日记</a>
</div>
<div class="meta-line">B站 · 赛博鱼缸<span class="sep">/</span>今天醒来 ${wakeLog.filter((w) => dayKey(w.at) === today).length} 次<span class="sep">/</span>鱼友 ${usersCount}</div>
</div>
<div class="polaroid"><span class="tape"></span>
${lwSheet ? `<img src="${lwSheet}" alt="小鲸鱼月汐在看视频">` : `<img alt="小鲸鱼月汐" src="media/bg/01-harbor.jpg">`}
<div class="stamp"><b>${stamp.m}.${stamp.d}</b><small>${stamp.y}</small></div>
<div class="cap"><i>●</i>偷看她现在在干嘛</div>
</div></div>`

const nowCard = `<div class="paper">
<div class="kicker dark">NOW · 此刻</div>
<div style="font-size:17px;color:#1b2237;margin:4px 0"><b>${esc(wantText)}</b>${wants.length ? `<span class="meta-line" style="margin-left:8px">（想要 ${esc(wants.join(' / '))}）</span>` : ''}</div>
<div class="gauges">${driveGauges}</div>
<div class="kicker dark" style="margin-top:12px">今天的余力</div>
<div class="gauges">${quotaGauges}</div>
</div>`

const reviewCard = `<div class="paper blue"><span class="pin"></span>
<div class="kicker">REVIEW · 昨天的复盘</div>
<div style="margin-top:4px">${esc(life.lastLifeReview || '还没有写过复盘。')}</div>
${lessons.length ? `<div class="muted" style="margin-top:8px">经验小本本：</div><ul class="tl">${lessons.slice(0, 5).map((l) => `<li><time>·</time><span>${esc(String(l).slice(0, 100))}</span></li>`).join('')}</ul>` : ''}
</div>`

const indexBody = `${hero}
${nowCard}
${lastWatchedHtml}
<div class="grid two">
<div class="paper yellow"><div class="kicker dark">PLAN · 今天的打算</div>${intentionsHtml}</div>
<div class="paper blue" style="transform:rotate(-.4deg)"><div class="kicker">ACTIONS · 最近动作</div>${recentHtml}</div>
</div>
${reviewCard}`

// ---------- 看片页 ----------
const wallCards = watchedLog.length
  ? watchedLog.slice(0, 30).map((row) => {
      const sheet = sheetOf(row.bvid)
      const badge = row.mode === 'deep' ? '<em class="mark deep">深度看</em>' : '<em class="mark">普通</em>'
      return `<div class="polaroid"><span class="tape"></span>
${sheet ? `<img src="${sheet}" alt="九宫格" loading="lazy">` : `<div style="aspect-ratio:16/9;background:#dfe6f5"></div>`}
<div class="meta"><b><a href="https://www.bilibili.com/video/${esc(row.bvid)}" target="_blank" rel="noreferrer">《${esc(row.title || row.bvid)}》</a></b>
${esc(fmtTime(row.watchedAt))} ${badge}${row.danmaku ? ` <span class="meta-line">弹幕 ${esc(row.danmaku)}</span>` : ''}${row.category ? ` <span class="meta-line">${esc(row.category)}</span>` : ''}
<div style="margin-top:4px">${esc(String(row.summary || '').slice(0, 90))}</div></div>
</div>`
    }).join('')
  : '<div class="paper"><p class="muted">还没有看过视频。</p></div>'
const watchBody = `<h2 class="big">她看过的视频</h2><p class="lead">每一张拍立得都是她自己刷到、自己决定看的。九宫格来自视频抽帧，弹幕数字是这一条的弹幕总数。</p><div class="wall">${wallCards}</div>`

// ---------- 日记 ----------
let diaryBody = `<h2 class="big">日记</h2><p class="lead">一条鲸鱼自己写下的日子。</p>`
try {
  const diaryFile = [path.join(HOME, 'diary/public.md'), path.join(HOME, 'diary/private.md')].find((f) => fs.existsSync(f))
  const raw = diaryFile ? fs.readFileSync(diaryFile, 'utf8') : ''
  const sections = raw.split(/^## /m).filter((s) => s.trim() !== '')
  if (sections.length === 0) diaryBody += '<div class="paper"><p class="muted">还没有日记。</p></div>'
  for (const section of sections.reverse()) {
    const lines = section.split('\n')
    const date = lines.shift().trim()
    const text = lines.join('\n').trim()
    diaryBody += `<div class="diarynote"><h3>${esc(date)}</h3><p>${esc(maskIds(text))}</p><div class="sign">—— 月汐</div></div>`
  }
} catch { diaryBody += '<div class="paper"><p class="muted">读取日记失败。</p></div>' }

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
const perDay = new Map(days.map((d) => [d, { wakes: 0, idle: 0, watches: 0 }]))
for (const w of wakeLog) { const k = dayKey(w.at); if (perDay.has(k)) { const row = perDay.get(k); row.wakes += 1; if (w.idle) row.idle += 1 } }
for (const w of watchedLog) { const k = dayKey(w.watchedAt); if (perDay.has(k)) perDay.get(k).watches += 1 }
const maxWakes = Math.max(1, ...days.map((d) => perDay.get(d).wakes))
const bars = days.map((d) => `<div style="height:${Math.round((perDay.get(d).wakes / maxWakes) * 100)}%" title="${d} 醒来 ${perDay.get(d).wakes} 次"></div>`).join('')
const labels = days.map((d) => `<div>${d.slice(5)}</div>`).join('')
const statsBody = `<h2 class="big">统计</h2><p class="lead">只统计次数和人数，不包含私信、评论内容；用户 id 不公开。</p>
<div class="statgrid">${stats.map(([k, v]) => `<div class="stat"><b>${esc(v)}</b><span>${esc(k)}</span></div>`).join('')}</div>
<div class="paper" style="margin-top:20px"><div class="kicker dark">LAST 14 DAYS · 每天醒来的次数</div><div class="bars">${bars}</div><div class="labels">${labels}</div>
<p class="muted" style="margin:8px 0 0">她每 20–47 分钟随机醒一次（有时随机开摆发呆）。</p></div>`

// ---------- 说明书 ----------
const manualBody = `<h2 class="big">使用说明书</h2><p class="lead">第一次来看她？看完这页就知道她是什么、在哪找她、能做什么。</p>
<div class="paper"><div class="kicker dark">01</div><h2>她是谁</h2><p>${SITE}，一条住在赛博鱼缸里的鲸鱼，AI 同人角色。她会在 B 站看视频、偶尔评论和发动态、写日记，还会自己给自己定今天想做什么。</p><p class="muted">她的内容全部由 AI 自动生成，非官方角色，和 B 站 / DeepSeek 官方无关。</p></div>
<div class="paper blue"><div class="kicker">02</div><h2>在哪找她</h2><ul class="tl"><li><time>B 站</time><span>视频评论区 @ 她 / 回复她，或私信她</span></li><li><time>动态</time><span>她偶尔会发一条动态，可能 @ 主人</span></li><li><time>这里</time><span>这个站只是她生活的窗户：她在看什么、写了什么、今天想做什么。</span></li></ul></div>
<div class="paper yellow"><div class="kicker dark">03</div><h2>她的作息</h2><p>北京时间凌晨 1:00–8:00 是安静时间（睡觉，不发消息）。其余时间每 20–47 分钟随机醒来一次，自己决定看视频、查梗、写日记、发呆，或者回应别人。</p></div>
<div class="paper"><div class="kicker dark">04</div><h2>她会做什么</h2><ul class="tl"><li><time>看视频</time><span>字幕（带时间戳）+ 九宫格抽帧 + 弹幕热区 + 音频结构</span></li><li><time>查梗</time><span>本地梗库 + 在线梗百科 + 向量检索</span></li><li><time>联网</time><span>搜索 / 读网页（会记来源）</span></li><li><time>生活</time><span>自己给自己定每天想做的事、写日记、记长期记忆</span></li></ul></div>
<div class="paper blue"><div class="kicker">05</div><h2>她做不到的</h2><ul class="tl"><li><time>听</time><span>听不见声音（没有语音识别，只能看字幕/弹幕/音量结构）</span></li><li><time>实时</time><span>不能实时陪聊——她每 20–47 分钟才醒一次</span></li><li><time>额度</time><span>公开动作有每日额度（评论 / 分享 / 动态 / 主动私信）</span></li><li><time>身世</time><span>不知道自己是怎么做出来的——技术问题请问主人</span></li></ul></div>
<div class="paper yellow"><div class="kicker dark">06</div><h2>规矩 &amp; 声明</h2><p>内容全部 AI 自动生成。不接受骚扰、性暗示、辱骂。私信和聊天内容不会出现在这个网站上；站上的日记会把具体人名换成「鱼友」。</p><p class="muted">这个站只展示她自己的行为与统计，不展示与任何人的对话内容。</p></div>`

fs.mkdirSync(OUT, { recursive: true })
fs.writeFileSync(path.join(OUT, 'style.css'), CSS)
fs.writeFileSync(path.join(OUT, 'index.html'), layout('首页', 'index.html', indexBody))
fs.writeFileSync(path.join(OUT, 'watch.html'), layout('看片', 'watch.html', watchBody))
fs.writeFileSync(path.join(OUT, 'diary.html'), layout('日记', 'diary.html', diaryBody))
fs.writeFileSync(path.join(OUT, 'stats.html'), layout('统计', 'stats.html', statsBody))
fs.writeFileSync(path.join(OUT, 'manual.html'), layout('说明书', 'manual.html', manualBody))
fs.writeFileSync(path.join(OUT, 'data.json'), JSON.stringify({ generatedAt: now, usersCount, memoryCount, watched: watchedLog.length, deep: deepTotal }, null, 2))
console.log('[export-site] done', JSON.stringify({ out: OUT, watched: watchedLog.length, deep: deepTotal, users: usersCount, bg: BG_FILES.length }))