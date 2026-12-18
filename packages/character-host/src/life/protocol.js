/**
 * 生活循环的「工具调用」协议（2026-12-16，P1）。
 *
 * 不走 DSH 原生 function-calling：让模型每步只输出一个 JSON：
 *   {"tool":"bili_browse","args":{"limit":5},"reason":"有点无聊"}
 *   {"tool":"idle","args":{"reason":"今天没什么想说的"}}
 * 循环由 loop.js 的 runLifeTurn 驱动，执行器在 lib/index.js。
 */

export function lifeToolCatalog() {
  return [
    'bili_state — 看当前时间、驱力、今日额度、正在看的视频（无参数）',
    'bili_browse {limit?} — 刷热门，返回若干视频（bvid/标题/分类/duration 秒/tooLong 标记/commented：true 表示这个视频已经评论过、不能再拿去 bili_share_comment）；超过 5 分钟的视频已经过滤掉',
    'bili_watch {bvid} — 看一个视频（字幕+画面+热评），它会变成"正在看的视频"；超过 5 分钟的视频会被拒绝（TOO_LONG），换一个短的',
    'bili_comments {bvid, limit?} — 读某个视频的热门评论',
    'meme_search {text} — 查梗（梗库/梗百科/RAG 向量/近音）',
    'memory_recall {query, uid?} — 回忆相关长期记忆',
    'web_search {query, limit?} — 联网搜索（Bing），返回约 5 条结果（标题/链接/摘要）',
    'web_read {url} — 读一个网页的正文（转 markdown，截断）',
    'diary_read {limit?} — 读最近的日记',
    'bili_comment {text} — 在"正在看的视频"下发一条顶楼评论',
    'bili_share_dm {text} — 私信把正在看的视频分享给主人（自动附视频链接）',
    'bili_dm {text} — 主动给主人发一条私信（1-200 字；每天最多 2 条、间隔 2 小时；只在想找人说话时用）',
    'bili_share_comment {text} — 在视频评论区发一条并 @ 主人，公开邀请主人一起看。（text 只写正文，不要自己写 @，会自动加上 @主人的真实昵称）',
    'bili_post_dynamic {text, mentionOwner?} — 发一条 B 站动态；mentionOwner=true 会在动态里 @ 主人（结构化 @节点）',
    'diary_write {text} — 写一篇私人日记',
    'remember {text, type?} — 记住一件事（type: fact|episodic|pattern|preference|commitment|boundary）',
    'meme_learn {term, meaning?, usage?} — 把一个梗收进知识库',
    'plan_reminder {minutes, what} — 过 N 分钟提醒自己一件事（1-1440）',
    'idle {reason} — 这次什么都不做（必须说为什么）'
  ].join('\n')
}

export function parseLifeToolDecision(raw) {
  const text = String(raw ?? '')
  const start = text.indexOf('{')
  const end = text.lastIndexOf('}')
  if (start === -1 || end <= start) return { ok: false, reason: 'invalid-json' }
  let value
  try {
    value = JSON.parse(text.slice(start, end + 1))
  } catch {
    return { ok: false, reason: 'invalid-json' }
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) return { ok: false, reason: 'invalid-shape' }
  const tool = typeof value.tool === 'string' && value.tool.trim() !== ''
    ? value.tool.trim()
    : (value.done === true ? 'idle' : '')
  if (tool === '') return { ok: false, reason: 'missing-tool' }
  const args = value.args && typeof value.args === 'object' && !Array.isArray(value.args) ? value.args : {}
  const reason = typeof value.reason === 'string' ? value.reason.trim() : ''
  if (tool === 'idle') {
    const why = typeof args.reason === 'string' && args.reason.trim() !== '' ? args.reason.trim() : reason
    if (why === '') return { ok: false, reason: 'missing-idle-reason' }
    return { ok: true, kind: 'idle', tool: 'idle', args: { reason: why.slice(0, 120) }, reason: why.slice(0, 120) }
  }
  return { ok: true, kind: 'tool', tool, args, reason: reason.slice(0, 160) }
}
