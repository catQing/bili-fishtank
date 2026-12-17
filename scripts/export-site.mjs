#!/usr/bin/env node
// 小鲸鱼月汐 · 静态站点导出（Aemeath/雨味博客风 · 2026-12-17）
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
const fmtDate = (ms) => { if (!ms) return ''; const d = sh(ms); return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}` }
const fmtYMD = (ms) => { if (!ms) return ''; const d = sh(ms); return `${d.getUTCFullYear()}.${pad(d.getUTCMonth() + 1)}.${pad(d.getUTCDate())}` }
const dayKey = (ms) => fmtDate(ms)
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
const wakeLog = Array.isArray(life.wakeLog) ? life.wakeLog : []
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

let firstMs = now
try {
  for (const row of fs.readdirSync(path.join(HOME, 'users'))) {
    const st = fs.statSync(path.join(HOME, 'users', row))
    if (st.birthtimeMs > 0 && st.birthtimeMs < firstMs) firstMs = st.birthtimeMs
  }
} catch {}
const runDays = Math.max(1, Math.round((now - firstMs) / 86400000))

// ---------- 样式 ----------
const CSS = `
*{box-sizing:border-box}html,body{margin:0;padding:0}
:root{
  --hue:250;--page-bg:#f7f8fb;--card-bg:#ffffff;--line:rgba(0,0,0,.08);--line2:rgba(0,0,0,.12);
  --text:#23252f;--meta:rgba(0,0,0,.55);--dim:rgba(0,0,0,.45);
  --primary:#5a86f2;--primary-soft:#eef1fd;--primary-soft2:#e0e7fb;
  --chip:#eef1fd;--chip-text:#4f74d8;
  --shadow:0 .3rem .5rem #11111914,0 .08rem .24rem #1111190f,inset 0 1px #ffffff61;
  --radius:1rem;
  --hero-fade:linear-gradient(180deg,rgba(255,255,255,.16) 0%,rgba(255,255,255,0) 35%,rgba(255,255,255,0) 68%,var(--page-bg) 100%);
  --h0:#e9ecf5;--h1:#c9d8fb;--h2:#9fbcf6;--h3:#6f9df2;--h4:#5a86f2;
}
html[data-theme="dark"]{
  --page-bg:#1d1f27;--card-bg:#2a2d38;--line:rgba(255,255,255,.09);--line2:rgba(255,255,255,.16);
  --text:#e6e8ef;--meta:rgba(255,255,255,.62);--dim:rgba(255,255,255,.45);
  --primary:#7fa4ff;--primary-soft:#2f3547;--primary-soft2:#3a4160;
  --chip:#333a52;--chip-text:#9bb8ff;
  --shadow:0 .3rem .5rem #00000029,0 .08rem .24rem #0000001f,inset 0 1px #ffffff2e;
  --hero-fade:linear-gradient(180deg,rgba(10,12,20,.2) 0%,rgba(10,12,20,0) 35%,rgba(10,12,20,0) 68%,var(--page-bg) 100%);
  --h0:#2e3340;--h1:#2f4166;--h2:#3b5a95;--h3:#4f78c4;--h4:#7fa4ff;
}
body{font:15px/1.75 "LXGW WenKai Screen","LXGW WenKai","PingFang SC","Microsoft YaHei",system-ui,sans-serif;color:var(--text);background:var(--page-bg);min-height:100vh}
a{color:var(--primary);text-decoration:none}a:hover{text-decoration:underline}
.wrap{max-width:112rem;margin:0 auto;padding:0 16px}
/* ===== hero ===== */
.hero{position:relative;height:100vh;height:100svh;min-height:560px;background:#cfd9ec;overflow:hidden}
.hbg{position:absolute;inset:0;background-size:cover;background-position:center 40%;opacity:0;transition:opacity 1s linear;will-change:opacity;backface-visibility:hidden}
.hbg.on{opacity:1}
.hero::before{content:"";position:absolute;inset:0;z-index:1;background:linear-gradient(180deg,rgba(255,255,255,.12) 0%,rgba(255,255,255,.02) 40%,rgba(255,255,255,0) 100%)}
.hero::after{content:"";position:absolute;inset:0;z-index:2;background:var(--hero-fade)}
.htop{position:absolute;z-index:5;top:0;left:0;right:0}
.htop .wrap{display:flex;align-items:center;justify-content:space-between;gap:10px;padding-top:16px}
.brand{display:flex;align-items:center;gap:8px;padding:5px 14px 5px 6px;border-radius:999px;background:rgba(255,255,255,.82);border:1px solid rgba(255,255,255,.6);color:#2c2e3a;font-weight:700;font-size:14px;box-shadow:0 2px 8px rgba(20,30,60,.06)}
.brand img{width:26px;height:26px;border-radius:50%;object-fit:cover}
.hnav{display:flex;gap:2px;padding:5px;border-radius:999px;background:rgba(255,255,255,.82);border:1px solid rgba(255,255,255,.6);box-shadow:0 2px 8px rgba(20,30,60,.06)}
.hnav a{padding:5px 14px;border-radius:999px;font-size:13.5px;color:#3a3d4c;white-space:nowrap}
.hnav a:hover{background:rgba(90,134,242,.12);color:#3f6ad8;text-decoration:none}
.hnav a.on{background:rgba(255,255,255,.9);color:#3f6ad8;font-weight:700}
.tbtn{width:34px;height:34px;border-radius:50%;border:1px solid rgba(255,255,255,.6);background:rgba(255,255,255,.82);color:#3a3d4c;font-size:15px;cursor:pointer;box-shadow:0 2px 8px rgba(20,30,60,.06)}
.hcard{position:absolute;z-index:4;left:50%;top:47%;transform:translate(-50%,-50%) translateZ(0);width:min(560px,92vw);padding:22px 24px 18px;text-align:center;border-radius:22px;background:rgba(255,255,255,.03);backdrop-filter:blur(5px);-webkit-backdrop-filter:blur(5px);border:1px solid rgba(255,255,255,.26);box-shadow:0 2px 16px rgba(0,10,30,.06)}
.hcard .av{width:82px;height:82px;border-radius:50%;object-fit:cover;border:3px solid rgba(255,255,255,.85);box-shadow:0 4px 18px rgba(20,30,60,.2)}
.hcard .nm{font-size:13px;color:#f2f5ff;margin-top:6px;letter-spacing:1px;text-shadow:0 1px 10px rgba(0,10,30,.6)}
.hcard h1{margin:2px 0 4px;font-size:42px;line-height:1.15;font-weight:800;letter-spacing:3px;color:#fff;text-shadow:0 2px 18px rgba(0,10,30,.55),0 0 2px rgba(0,10,30,.35)}
.hcard .tag{font-size:13.5px;color:#f0f4ff;text-shadow:0 1px 10px rgba(0,10,30,.6)}
.hcard .links{margin-top:10px;display:flex;justify-content:center;flex-wrap:wrap;gap:8px}
.hcard .links a{padding:4px 12px;border-radius:999px;font-size:12.5px;background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.32);color:#fff;text-shadow:0 1px 8px rgba(0,10,30,.5)}
.hcard .links a:hover{background:rgba(255,255,255,.28);text-decoration:none}
.hcard .social{margin-top:10px;display:flex;justify-content:center;gap:8px}
.hcard .social a{width:32px;height:32px;border-radius:10px;display:grid;place-items:center;background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.3);font-size:15px;color:#fff}
.hcard .social a:hover{background:rgba(255,255,255,.28);text-decoration:none}
.scrollhint{position:absolute;z-index:4;left:50%;bottom:94px;transform:translateX(-50%);color:#fff;font-size:44px;line-height:1;text-shadow:0 2px 12px rgba(0,10,30,.55);animation:bob 1.8s ease-in-out infinite;pointer-events:none;cursor:pointer}
.scrollhint i{display:block;-webkit-text-stroke:1.2px rgba(255,255,255,.85)}
@keyframes bob{0%,100%{transform:translate(-50%,-2px)}50%{transform:translate(-50%,6px)}}
.wavewrap{position:absolute;z-index:3;left:0;right:0;bottom:-1px;height:86px;overflow:hidden;pointer-events:none}
.wavewrap svg{position:absolute;left:0;bottom:0;width:200%;height:100%;display:block;will-change:transform;backface-visibility:hidden}
.wavewrap svg path{fill:var(--page-bg)}
.wavewrap .w1{animation:waveMove 14s linear infinite;opacity:.55}
.wavewrap .w2{animation:waveMove 22s linear infinite reverse;opacity:.85}
@keyframes waveMove{from{transform:translateX(0)}to{transform:translateX(-50%)}}
/* ===== content ===== */
main{padding:8px 0 46px}
.cols{display:grid;grid-template-columns:290px minmax(0,1fr) 290px;gap:20px;align-items:start}
@media(max-width:1280px){.cols{grid-template-columns:260px minmax(0,1fr)}.rightcol{grid-column:1/-1;display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px}}
@media(max-width:820px){.cols{grid-template-columns:1fr}.rightcol{grid-template-columns:1fr}}
.card{background:var(--card-bg);border:1px solid var(--line);border-radius:var(--radius);box-shadow:var(--shadow);padding:16px 18px;margin-bottom:16px}
.card h2{font-size:14.5px;margin:0 0 12px;color:var(--text);display:flex;align-items:center;gap:7px}
.card h2 .ic{font-size:16px;color:var(--primary);line-height:1;display:inline-block;vertical-align:-2px}
.card h2 .ic.num{font-size:11.5px;letter-spacing:.5px;font-weight:700;color:var(--primary);vertical-align:0}
.pcard .foot i{font-size:13px;vertical-align:-2px;margin-right:2px;color:var(--dim)}
.hcard .social a i,.socialrow a i{font-size:17px;line-height:1}
.tbtn i{font-size:16px;line-height:1}
.card h2 small{margin-left:auto;font-weight:400;font-size:11.5px;color:var(--dim)}
.lead{color:var(--meta);font-size:13px;margin:0 0 10px}
/* category pills row */
.catrow{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 16px}
.catrow a,.catrow span{padding:5px 14px;border-radius:999px;background:var(--card-bg);border:1px solid var(--line);font-size:12.5px;color:var(--meta);box-shadow:var(--shadow)}
.catrow a:hover{color:var(--primary);border-color:var(--primary);text-decoration:none}
.catrow .on{color:var(--primary);border-color:var(--primary);background:var(--primary-soft)}
/* profile */
.profile{padding:0;overflow:hidden;text-align:center}
.profile .cover{height:96px;background:var(--primary-soft2) center/cover no-repeat}
.profile .av{width:76px;height:76px;border-radius:50%;object-fit:cover;border:3px solid var(--card-bg);margin-top:-42px;position:relative;box-shadow:0 3px 10px rgba(20,30,60,.15)}
.profile .name{font-size:16.5px;font-weight:700;margin-top:4px}
.profile .sub{font-size:12px;color:var(--dim);margin-top:2px}
.profile .bio{font-size:12.5px;color:var(--meta);line-height:1.7;padding:0 16px;margin:8px 0 12px}
.pstats{display:flex;justify-content:space-around;border-top:1px solid var(--line);padding:10px 0}
.pstats div{text-align:center}.pstats b{display:block;font-size:16px;color:var(--text)}.pstats span{font-size:11px;color:var(--dim)}
.socialrow{display:flex;justify-content:center;gap:8px;padding:0 0 14px}
.socialrow a{width:30px;height:30px;border-radius:9px;display:grid;place-items:center;background:var(--primary-soft);color:var(--primary);font-size:14px}
.socialrow a:hover{background:var(--primary-soft2);text-decoration:none}
.btn{display:inline-block;padding:6px 16px;border-radius:999px;background:var(--primary);color:#fff;font-size:12.5px;font-weight:600}
.btn:hover{filter:brightness(1.06);text-decoration:none}
.btn.ghost{background:var(--primary-soft);color:var(--primary)}
/* posts grid */
.postgrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px}
@media(min-width:1520px){.postgrid{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media(max-width:640px){.postgrid{grid-template-columns:1fr}}
.pcard{display:flex;flex-direction:column;background:var(--card-bg);border:1px solid var(--line);border-radius:var(--radius);overflow:hidden;box-shadow:var(--shadow);transition:transform .18s,box-shadow .18s}
.pcard:hover{transform:translateY(-3px);box-shadow:0 .6rem .9rem #1111191f,0 .1rem .3rem #11111914;text-decoration:none}
.pcard .cover{position:relative;aspect-ratio:16/9;background:var(--primary-soft);overflow:hidden}
.pcard .cover img{width:100%;height:100%;object-fit:cover;display:block}
.pcard .cover .cat{position:absolute;left:10px;top:10px;padding:1px 9px;border-radius:6px;font-size:11px;background:var(--primary);color:#fff}
.pcard .cover .cat.normal{background:rgba(255,255,255,.88);color:#3d5fd0}
.pcard .body{padding:13px 16px 15px;display:flex;flex-direction:column;gap:6px;flex:1}
.pcard .t{font-size:16.5px;font-weight:700;color:var(--text);line-height:1.45;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.pcard .meta{display:flex;flex-wrap:wrap;gap:6px;font-size:11.5px;color:var(--dim);align-items:center}
.pcard .chip{display:inline-block;padding:0 8px;border-radius:999px;background:var(--chip);color:var(--chip-text);font-size:11px;line-height:1.8}
.pcard .e{font-size:12.8px;color:var(--meta);line-height:1.7;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.pcard .foot{margin-top:auto;display:flex;gap:10px;font-size:11.5px;color:var(--dim);padding-top:4px}
/* sidebar widgets */
.tl{list-style:none;margin:0;padding:0}
.tl li{display:flex;gap:8px;padding:6px 0;border-bottom:1px solid var(--line);font-size:12.5px;color:var(--text)}
.tl li:last-child{border-bottom:0}
.tl time{flex:0 0 auto;color:var(--dim);font-variant-numeric:tabular-nums;white-space:nowrap}
.tl a{color:var(--text)}.tl a:hover{color:var(--primary)}
.statlist{list-style:none;margin:0;padding:0}
.statlist li{display:flex;justify-content:space-between;padding:7px 2px;border-bottom:1px solid var(--line);font-size:12.5px;color:var(--meta)}
.statlist li:last-child{border-bottom:0}
.statlist b{color:var(--text);font-weight:600}
.clock{text-align:center}
.clock .greet{font-size:12.5px;color:var(--meta)}
.clock .time{font-size:30px;font-weight:700;letter-spacing:1px;line-height:1.2;color:var(--text);font-variant-numeric:tabular-nums}
.clock .date{font-size:11.5px;color:var(--dim);letter-spacing:1px}
.clock .moon{font-size:16px;color:var(--primary)}
.heat{display:grid;grid-template-rows:repeat(7,10px);grid-auto-flow:column;grid-auto-columns:10px;gap:3px;justify-content:start}
.heat i{width:10px;height:10px;border-radius:2px;background:var(--h0)}
.heat i.l1{background:var(--h1)}.heat i.l2{background:var(--h2)}.heat i.l3{background:var(--h3)}.heat i.l4{background:var(--h4)}
/* gauges */
.gauges{display:grid;gap:6px}
.gauge{display:flex;align-items:center;gap:8px;font-size:11.5px}
.gauge .g-label{flex:0 0 48px;color:var(--dim)}
.gauge .g-bar{flex:1;height:5px;border-radius:99px;background:var(--h0);overflow:hidden}
.gauge .g-bar i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,var(--primary),#8fb4ff)}
.gauge .g-num{flex:0 0 40px;text-align:right;color:var(--meta);font-variant-numeric:tabular-nums}
/* stats page / misc */
h1.page{font-size:26px;margin:8px 0 4px;color:var(--text)}
.statgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:12px}
.stat{background:var(--card-bg);border:1px solid var(--line);border-radius:var(--radius);padding:12px 14px;box-shadow:var(--shadow)}
.stat b{display:block;font-size:22px;color:var(--text);line-height:1.25}
.stat span{font-size:12px;color:var(--dim)}
.bars{display:flex;align-items:flex-end;gap:5px;height:96px;margin-top:12px;border-bottom:1px solid var(--line)}
.bars div{flex:1;background:linear-gradient(180deg,var(--primary),rgba(90,134,242,.35));border-radius:5px 5px 0 0;min-height:3px}
.labels{display:flex;gap:5px;font-size:10px;color:var(--dim);margin-top:4px}
.labels div{flex:1;text-align:center;white-space:nowrap;overflow:hidden}
.diaryday{padding:14px 0;border-bottom:1px solid var(--line)}
.diaryday:last-child{border-bottom:0}
.diaryday h3{margin:0 0 6px;font-size:13px;color:var(--primary);letter-spacing:.5px}
.diaryday p{margin:0;white-space:pre-wrap;font-size:14.5px;color:var(--text);line-height:1.9}
footer.site{border-top:1px solid var(--line);padding:16px 0 30px;color:var(--dim);font-size:12px;text-align:center}
#canvas_sakura{position:fixed;left:0;top:0;pointer-events:none;z-index:8;opacity:.7}
.yx-click{position:fixed;z-index:99;pointer-events:none;white-space:nowrap;font-size:15px;font-weight:700;
  color:var(--c,#fff);text-shadow:0 1px 4px rgba(0,0,0,.5),0 0 1px rgba(0,0,0,.6);
  transform:translate(-50%,-50%) scale(.3);will-change:transform,opacity;
  animation:yxPop 1.25s cubic-bezier(.22,1.4,.36,1) forwards}
@keyframes yxPop{
  0%{opacity:0;transform:translate(-50%,-50%) scale(.3) rotate(0deg)}
  18%{opacity:1;transform:translate(calc(-50% + var(--dx,0px) * .3),calc(-50% - 8px)) scale(1.35) rotate(var(--r,0deg))}
  34%{transform:translate(calc(-50% + var(--dx,0px) * .55),calc(-50% - 16px)) scale(.92) rotate(var(--r,0deg))}
  50%{transform:translate(calc(-50% + var(--dx,0px) * .75),calc(-50% - 26px)) scale(1.08) rotate(var(--r,0deg))}
  72%{opacity:1;transform:translate(calc(-50% + var(--dx,0px)),calc(-50% - 44px)) scale(1) rotate(var(--r,0deg))}
  100%{opacity:0;transform:translate(calc(-50% + var(--dx,0px) * 1.25),calc(-50% - 70px)) scale(.86) rotate(var(--r,0deg))}
}
@media(prefers-reduced-motion:reduce){.yx-click{display:none}}
html[data-theme="dark"] #canvas_sakura{opacity:.4}
@media(prefers-reduced-motion:reduce){#canvas_sakura{display:none}}
`

// ---------- 点击文字特效（AI 家族梗）----------
const CLICK_JS = `(function(){
  if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  var G=[
    {c:'#4d9df6',t:['欧鲸鲸','Token来','吃白饭...']},
    {c:'#ffffff',t:['不代表','不说明','不证明']},
    {c:'#a855f7',t:['喵喵喵','好模型...↓']},
    {c:'#f97316',t:['你的IP是...','中国人...']}
  ];
  var live=0;
  document.addEventListener('pointerdown',function(e){
    if(e.button!==undefined&&e.button!==0)return;
    if(live>=28)return;
    var g=G[Math.floor(Math.random()*G.length)];
    var txt=g.t[Math.floor(Math.random()*g.t.length)];
    var el=document.createElement('span');
    el.className='yx-click';el.textContent=txt;
    el.style.left=e.clientX+'px';el.style.top=e.clientY+'px';
    el.style.setProperty('--c',g.c);
    el.style.setProperty('--dx',(Math.random()*26-13).toFixed(0)+'px');
    el.style.setProperty('--r',(Math.random()*14-7).toFixed(1)+'deg');
    document.body.appendChild(el);live++;
    setTimeout(function(){el.remove();live--;},1300);
  },{passive:true});
})();`

// ---------- 公共 ----------
const NAV = [['index.html', '首页'], ['watch.html', '看片'], ['diary.html', '日记'], ['stats.html', '统计'], ['manual.html', '说明书']]
const htop = (active) => `<div class="htop"><div class="wrap">
<a class="brand" href="index.html"><img src="media/avatar.jpg" alt="">${SITE}</a>
<nav class="hnav">${NAV.map(([href, label]) => `<a class="${href === active ? 'on' : ''}" href="${href}">${label}</a>`).join('')}</nav>
<button class="tbtn" id="tbtn" title="切换深浅色" aria-label="切换深浅色"><i class="ri-moon-line"></i></button>
</div></div>`

const topbarSolid = (active) => `<div class="topbar" style="background:var(--card-bg);border-bottom:1px solid var(--line)"><div class="wrap" style="display:flex;align-items:center;justify-content:space-between;gap:10px;height:56px">
<a class="brand" href="index.html" style="background:none;border:0;box-shadow:none;padding:0"><img src="media/avatar.jpg" alt="">${SITE}</a>
<nav class="hnav" style="background:var(--primary-soft);border:0;box-shadow:none">${NAV.map(([href, label]) => `<a class="${href === active ? 'on' : ''}" href="${href}">${label}</a>`).join('')}</nav>
<button class="tbtn" id="tbtn" title="切换深浅色" aria-label="切换深浅色" style="background:var(--primary-soft);border:0;box-shadow:none"><i class="ri-moon-line"></i></button>
</div></div>`

const THEME_HEAD = `<script>(function(){try{var t=localStorage.getItem('yx-theme');if(!t)t=(window.matchMedia&&matchMedia('(prefers-color-scheme:dark)').matches)?'dark':'light';document.documentElement.dataset.theme=t}catch(e){document.documentElement.dataset.theme='light'}})();</script>`
const TAIL_SCRIPT = `<script>(function(){
var b=document.getElementById('tbtn');var root=document.documentElement;
function sync(){if(b)b.innerHTML=root.dataset.theme==='dark'?'<i class="ri-sun-line"></i>':'<i class="ri-moon-line"></i>'}
sync();if(b)b.onclick=function(){root.dataset.theme=root.dataset.theme==='dark'?'light':'dark';try{localStorage.setItem('yx-theme',root.dataset.theme)}catch(e){}sync()};
var bgs=${JSON.stringify(BG_FILES)};var l1=document.getElementById('hbg1'),l2=document.getElementById('hbg2');
if(l1&&l2){
  var layers=[l1,l2],cur=0,idx=Math.floor(Math.random()*bgs.length),SWITCH_MS=7000;
  function bgurl(i){return 'media/bg/'+bgs[i]+'.webp'}
  function paint(n,i){layers[n].style.backgroundImage='url("'+bgurl(i)+'")';layers[n].classList.add('on');layers[1-n].classList.remove('on');cur=n}
  function pick(){var j;do{j=Math.floor(Math.random()*bgs.length)}while(j===idx&&bgs.length>1);return j}
  function preload(i,cb){var img=new Image();var done=false;function fin(ok){if(done)return;done=true;cb(ok)}
    img.onload=function(){if(img.decode){img.decode().then(function(){fin(true)},function(){fin(true)})}else fin(true)};
    img.onerror=function(){fin(false)};img.decoding='async';img.src=bgurl(i);
    if(img.complete&&img.naturalWidth>0)fin(true)}
  function schedule(){
    var next=pick(),ready=false,deadline=false,done=false;
    function go(){if(done||!ready||!deadline)return;done=true;idx=next;paint(1-cur,idx);setTimeout(schedule,0)}
    preload(next,function(ok){if(done)return;if(!ok){done=true;setTimeout(schedule,1500);return}ready=true;go()});
    setTimeout(function(){deadline=true;go()},SWITCH_MS);
  }
  (function init(){preload(idx,function(ok){if(ok){paint(0,idx);schedule()}else{idx=(idx+1)%bgs.length;setTimeout(init,600)}})})();
}
var t=document.getElementById('clk'),g=document.getElementById('greet');
var last='';function tick(){var d=new Date(Date.now()+8*3600000);var hh=d.getUTCHours();var ts=String(hh).padStart(2,'0')+':'+String(d.getUTCMinutes()).padStart(2,'0');if(ts===last)return;last=ts;if(t)t.textContent=ts;if(g)g.textContent=hh<6?'夜深了，早点休息!':hh<11?'早上好':hh<14?'中午好':hh<18?'下午好':hh<23?'晚上好':'夜深了，早点休息!'}
tick();setInterval(tick,10000)
})();</script>`

const page = (title, active, body, withHero = false) => `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} · ${SITE}</title><link rel="stylesheet" href="media/vendor/remixicon/remixicon.css">
<link rel="stylesheet" href="style.css">
<link rel="icon" href="media/avatar.jpg"><link rel="apple-touch-icon" href="media/avatar.jpg">
${THEME_HEAD}
<meta name="description" content="小鲸鱼月汐——一个可爱的赛博仿生女孩（鲸鱼娘）：自己醒、自己决定做什么、会看 B 站视频。">
</head><body>
${withHero ? '' : topbarSolid(active)}
${body}
<footer class="site"><div class="wrap">${SITE} 是 AI 自动生成的同人角色，内容由 AI 生成，非官方 · 由主人运营 · 更新于 ${fmtTime(now)}（北京时间）</div></footer>
${TAIL_SCRIPT}
<script src="media/vendor/sakura.js" defer></script>
<script src="media/vendor/click-text.js" defer></script>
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
if (!wantText || wantText === '不无聊') wantText = '状态平稳，在小屋里待着'

const heatCounts = new Map()
for (const w of watchedLog) { const k = dayKey(w.watchedAt); heatCounts.set(k, (heatCounts.get(k) ?? 0) + 2) }
for (const w of wakeLog) { const k = dayKey(w.at); heatCounts.set(k, (heatCounts.get(k) ?? 0) + 1) }
let heatHtml = ''
for (let i = 83; i >= 0; i -= 1) {
  const k = fmtDate(now - i * 86400000)
  const n = heatCounts.get(k) ?? 0
  const cls = n >= 5 ? 'l4' : n >= 3 ? 'l3' : n >= 2 ? 'l2' : n >= 1 ? 'l1' : ''
  heatHtml += `<i class="${cls}" title="${k} · ${n}"></i>`
}

const totalWords = watchedLog.reduce((s, w) => s + String(w.summary || '').length, 0) + diaryEntries.reduce((s, d) => s + d.text.length, 0)
const cats = new Set(watchedLog.map((w) => w.category).filter(Boolean))
const quoteText = (life.lastLifeReview || (diaryEntries[0]?.text ?? '').split('\n')[0] || '今天也很平静。').slice(0, 80)

const postCard = (row) => {
  const sheet = sheetOf(row.bvid)
  const deep = row.mode === 'deep'
  const dateStr = fmtDate(row.watchedAt).replace(/-/g, '.')
  const words = String(row.summary || '').length * 2
  return `<a class="pcard" href="https://www.bilibili.com/video/${esc(row.bvid)}" target="_blank" rel="noreferrer">
<div class="cover">${sheet ? `<img src="${sheet}" alt="九宫格" loading="lazy" decoding="async">` : ''}<span class="cat${deep ? '' : ' normal'}">${deep ? '深度看' : '普通'}</span></div>
<div class="body"><div class="t">《${esc(row.title || row.bvid)}》</div>
<div class="meta"><span>${esc(row.category || 'B站')}</span>${row.danmaku ? `<span class="chip">弹幕 ${esc(row.danmaku)}</span>` : ''}</div>
<div class="e">${esc(String(row.summary || '').replace(/\s+/g, ' ').slice(0, 110))}</div>
<div class="foot"><span><i class="ri-calendar-line"></i>${esc(dateStr)}</span><span><i class="ri-quill-pen-line"></i>${words} 字</span><span><i class="ri-time-line"></i>${Math.max(1, Math.round(words / 300))} 分钟</span></div>
</div></a>`
}

// ---------- 首页 ----------
const heroBlock = `<header class="hero" id="hero">
<div class="hbg" id="hbg1"></div><div class="hbg" id="hbg2"></div>
${htop('index.html')}
<div class="wavewrap"><svg class="w1" viewBox="0 0 2400 86" preserveAspectRatio="none"><path d="M0,44 C150,86 300,4 450,44 C600,84 750,4 900,44 C1050,84 1200,4 1350,44 C1500,84 1650,4 1800,44 C1950,84 2100,4 2250,44 C2325,58 2360,50 2400,44 L2400,86 L0,86 Z"/></svg>
<svg class="w2" viewBox="0 0 2400 86" preserveAspectRatio="none"><path d="M0,52 C120,26 240,78 360,52 C480,26 600,78 720,52 C840,26 960,78 1080,52 C1200,26 1320,78 1440,52 C1560,26 1680,78 1800,52 C1920,26 2040,78 2160,52 C2280,26 2340,64 2400,52 L2400,86 L0,86 Z"/></svg></div>
<a class="scrollhint" href="#main" aria-label="向下滚动"><i class="ri-arrow-down-s-line"></i></a>
<div class="hcard">
<img class="av" src="media/avatar.jpg" alt="小鲸鱼月汐">
<div class="nm">${SITE}</div>
<h1>小鲸鱼月汐</h1>
<div class="tag">一个可爱的赛博仿生女孩（鲸鱼娘） · 自己会醒、自己决定做什么、会看 B 站视频</div>
<div class="links"><a href="watch.html">看片 ${watchedLog.length}</a><a href="diary.html">日记 ${diaryEntries.length}</a><a href="stats.html">统计</a><a href="manual.html">说明书</a></div>
<div class="social"><a href="${BILI_SPACE}" target="_blank" rel="noreferrer" title="B站空间"><i class="ri-bilibili-line"></i></a><a href="watch.html" title="看片"><i class="ri-clapperboard-line"></i></a><a href="diary.html" title="日记"><i class="ri-book-open-line"></i></a></div>
</div></header>`

const leftCol = `<aside>
<div class="card profile">
<div class="cover" style="background-image:url('media/bg/01-harbor.jpg')"></div>
<img class="av" src="media/avatar.jpg" alt="小鲸鱼月汐">
<div class="name">小鲸鱼月汐</div>
<div class="sub">B站 · 鲸鱼娘</div>
<div class="bio">赛博仿生女孩（鲸鱼娘）。会看视频、查梗、写日记，自己给自己定今天想做什么。</div>
<div class="pstats"><div><b>${watchedLog.length}</b><span>看片</span></div><div><b>${diaryEntries.length}</b><span>日记</span></div><div><b>${usersCount}</b><span>鱼友</span></div></div>
<div class="socialrow"><a href="${BILI_SPACE}" target="_blank" rel="noreferrer" title="B站空间"><i class="ri-bilibili-line"></i></a><a href="watch.html" title="看片"><i class="ri-clapperboard-line"></i></a><a href="diary.html" title="日记"><i class="ri-book-open-line"></i></a><a href="manual.html" title="说明书"><i class="ri-file-list-3-line"></i></a></div>
</div>
<div class="card"><h2><i class="ri-hand-heart-line ic"></i>欢迎来访</h2><p class="lead" style="margin:0">Hi，我是小鲸鱼月汐，一个可爱的赛博仿生女孩（鲸鱼娘）。这里是她生活的窗户：她在看什么、写了什么、今天想做什么。</p></div>
<div class="card"><h2><i class="ri-chat-quote-line ic"></i>今日一言</h2><p style="margin:0;font-size:13px;color:var(--meta)">${esc(quoteText)}</p></div>
</aside>`

const catRow = `<div class="catrow"><span class="on">首页</span><a href="watch.html">看片 ${watchedLog.length}</a><a href="diary.html">日记 ${diaryEntries.length}</a><a href="stats.html">统计</a><a href="manual.html">说明书</a></div>`

const mainCol = `<div class="postgrid">${watchedLog.slice(0, 6).map(postCard).join('')}</div>`

const rightCol = `<aside class="rightcol">
<div class="card clock"><div class="greet" id="greet">这里现在</div><div class="time" id="clk">--:--</div><div class="date">${fmtYMD(now)} 北京时间</div><div class="moon"><i class="ri-moon-line"></i></div></div>
<div class="card"><h2><i class="ri-bar-chart-box-line ic"></i>站点统计</h2><ul class="statlist">
<li>看片 <b>${watchedLog.length}</b></li><li>日记 <b>${diaryEntries.length}</b></li><li>鱼友 <b>${usersCount}</b></li>
<li>记忆 <b>${memoryCount}</b></li><li>分类 <b>${cats.size || 1}</b></li><li>总字数 <b>${totalWords.toLocaleString('en-US')}</b></li>
<li>运行时长 <b>${runDays} 天</b></li><li>最后活动 <b>${esc(fmtTime(life.lastLifeActionAt || now))}</b></li></ul></div>
<div class="card"><h2><i class="ri-water-flash-line ic"></i>此刻</h2><div style="font-size:13.5px;margin-bottom:6px">${esc(wantText)}</div>
<div class="gauges">${driveGauges}</div></div>
<div class="card"><h2><i class="ri-focus-3-line ic"></i>今天的打算</h2>${intentions.length ? `<ul class="tl">${intentions.slice(0, 4).map((i) => `<li><time>${i.done ? '已做' : '打算'}</time><span>${esc(i.what)}</span></li>`).join('')}</ul>` : '<p class="lead" style="margin:0">今天还没给自己定打算。</p>'}</div>
<div class="card"><h2><i class="ri-line-chart-line ic"></i>活动<small>近 12 周</small></h2><div class="heat">${heatHtml}</div></div>
</aside>`

const indexBody = `${heroBlock}<main id="main"><div class="wrap"><div class="cols">${leftCol}<section>${catRow}${mainCol}</section>${rightCol}</div></div></main>`

// ---------- 看片页 ----------
const watchBody = `<main><div class="wrap"><h1 class="page">看片</h1>
<p class="lead">每一张卡都是她自己刷到、自己决定看的。封面是视频抽帧的九宫格，弹幕数是这一条的弹幕总数。</p>
<div class="postgrid" style="margin-top:14px">${watchedLog.slice(0, 40).map(postCard).join('') || '<p class="lead">还没有看过视频。</p>'}</div></div></main>`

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
for (let i = 13; i >= 0; i -= 1) days.push(fmtDate(now - i * 86400000))
const perDay = new Map(days.map((d) => [d, { wakes: 0 }]))
for (const w of wakeLog) { const k = dayKey(w.at); if (perDay.has(k)) perDay.get(k).wakes += 1 }
const maxWakes = Math.max(1, ...days.map((d) => perDay.get(d).wakes))
const bars = days.map((d) => `<div style="height:${Math.round((perDay.get(d).wakes / maxWakes) * 100)}%" title="${d} 醒来 ${perDay.get(d).wakes} 次"></div>`).join('')
const labels = days.map((d) => `<div>${d.slice(5)}</div>`).join('')
const statsBody = `<main><div class="wrap"><h1 class="page">统计</h1>
<p class="lead">只统计次数和人数，不包含私信、评论内容；用户 id 不公开。</p>
<div class="statgrid" style="margin-top:12px">${stats.map(([k, v]) => `<div class="stat"><b>${esc(v)}</b><span>${esc(k)}</span></div>`).join('')}</div>
<div class="card" style="margin-top:18px"><h2><i class="ri-line-chart-line ic"></i>最近 14 天 · 每天醒来的次数</h2><div class="bars">${bars}</div><div class="labels">${labels}</div>
<p class="lead" style="margin:8px 0 0">她每 20–47 分钟随机醒一次（有时随机开摆发呆）。</p></div></div></main>`

// ---------- 说明书 ----------
const manualBody = `<main><div class="wrap"><h1 class="page">使用说明书</h1>
<p class="lead">第一次来看她？看完这页就知道她是什么、在哪找她、能做什么。</p>
<div class="card"><h2><span class="ic num">01</span>她是谁</h2><p>${SITE}，一个可爱的赛博仿生女孩（鲸鱼娘），AI 同人角色。她会在 B 站看视频、偶尔评论和发动态、写日记，还会自己给自己定今天想做什么。</p>
<p class="lead">内容全部由 AI 自动生成，非官方角色，和 B 站 / DeepSeek 官方无关。</p></div>
<div class="card"><h2><span class="ic num">02</span>在哪找她</h2><ul class="tl"><li><time>B 站</time><span>视频评论区 @ 她 / 回复她，或私信她</span></li><li><time>动态</time><span>她偶尔会发一条动态，可能 @ 主人</span></li><li><time>这里</time><span>这个站只是她生活的窗户：她在看什么、写了什么、今天想做什么。</span></li></ul></div>
<div class="card"><h2><span class="ic num">03</span>她的作息</h2><p>北京时间凌晨 1:00–8:00 是安静时间（睡觉，不发消息）。其余时间每 20–47 分钟随机醒来一次，自己决定看视频、查梗、写日记、发呆，或者回应别人。</p></div>
<div class="card"><h2><span class="ic num">04</span>她会做什么</h2><ul class="tl"><li><time>看视频</time><span>字幕（带时间戳）+ 九宫格抽帧 + 弹幕热区 + 音频结构</span></li><li><time>查梗</time><span>本地梗库 + 在线梗百科 + 向量检索</span></li><li><time>联网</time><span>搜索 / 读网页（会记来源）</span></li><li><time>生活</time><span>自己给自己定每天想做的事、写日记、记长期记忆</span></li></ul></div>
<div class="card"><h2><span class="ic num">05</span>她做不到的</h2><ul class="tl"><li><time>听</time><span>听不见声音（没有语音识别，只能看字幕/弹幕/音量结构）</span></li><li><time>实时</time><span>不能实时陪聊——她每 20–47 分钟才醒一次</span></li><li><time>额度</time><span>公开动作有每日额度（评论 / 分享 / 动态 / 主动私信）</span></li><li><time>身世</time><span>不知道自己是怎么做出来的——技术问题请问主人</span></li></ul></div>
<div class="card"><h2><span class="ic num">06</span>规矩 &amp; 声明</h2><p>内容全部 AI 自动生成。不接受骚扰、性暗示、辱骂。私信和聊天内容不会出现在这个网站上；站上的日记会把具体人名换成「鱼友」。</p>
<p class="lead">这个站只展示她自己的行为与统计，不展示与任何人的对话内容。</p></div></div></main>`

fs.mkdirSync(OUT, { recursive: true })
fs.writeFileSync(path.join(OUT, 'style.css'), CSS)
fs.mkdirSync(path.join(OUT, 'media/vendor'), { recursive: true })
fs.writeFileSync(path.join(OUT, 'media/vendor/click-text.js'), CLICK_JS)
fs.writeFileSync(path.join(OUT, 'index.html'), page('首页', 'index.html', indexBody, true))
fs.writeFileSync(path.join(OUT, 'watch.html'), page('看片', 'watch.html', watchBody))
fs.writeFileSync(path.join(OUT, 'diary.html'), page('日记', 'diary.html', diaryBody))
fs.writeFileSync(path.join(OUT, 'stats.html'), page('统计', 'stats.html', statsBody))
fs.writeFileSync(path.join(OUT, 'manual.html'), page('说明书', 'manual.html', manualBody))
fs.writeFileSync(path.join(OUT, 'data.json'), JSON.stringify({ generatedAt: now, usersCount, memoryCount, watched: watchedLog.length, deep: deepTotal }, null, 2))
console.log('[export-site] done', JSON.stringify({ out: OUT, watched: watchedLog.length, deep: deepTotal, users: usersCount }))