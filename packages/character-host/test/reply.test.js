import test from 'node:test'
import assert from 'node:assert/strict'
import { parseReplyDecision, parseCommentDraft } from '../src/engine/reply-contract.js'
import { composeReplyPrompt, composeWatchPrompt, parsePlainReply } from '../src/engine/prompt.js'

const HEADINGS = ['[身份]', '[说话方式]', '[当前状态]', '[当前关系]', '[相关记忆]', '[热梗上下文]', '[最近对话]', '[这条消息]', '[平台边界]', '[任务]']

test('accepts a valid reply decision', () => {
  const raw = '{"action":"reply","text":"晚安","reason":"打招呼","tone":{"warmth":0.6}}'
  const result = parseReplyDecision(raw)
  assert.equal(result.ok, true)
  assert.equal(result.value.action, 'reply')
  assert.equal(result.value.text, '晚安')
  assert.deepEqual(result.value.tone, { warmth: 0.6 })
})

test('accepts a valid skip decision with a reason', () => {
  const result = parseReplyDecision('{"action":"skip","text":"","reason":"不想回"}')
  assert.equal(result.ok, true)
  assert.equal(result.value.action, 'skip')
  assert.equal(result.value.reason, '不想回')
})

test('rejects an empty or missing reply text', () => {
  assert.deepEqual(parseReplyDecision('{"action":"reply","text":""}'), { ok: false, reason: 'invalid-text' })
  assert.deepEqual(parseReplyDecision('{"action":"reply","reason":"x"}'), { ok: false, reason: 'invalid-text' })
})

test('rejects a skip without a non-empty reason', () => {
  assert.deepEqual(parseReplyDecision('{"action":"skip"}'), { ok: false, reason: 'missing-skip-reason' })
  assert.deepEqual(parseReplyDecision('{"action":"skip","reason":""}'), { ok: false, reason: 'missing-skip-reason' })
})

test('rejects malformed JSON', () => {
  assert.deepEqual(parseReplyDecision('not json'), { ok: false, reason: 'invalid-json' })
  assert.deepEqual(parseReplyDecision('{"action":"reply",'), { ok: false, reason: 'invalid-json' })
})

test('rejects non-string reply text', () => {
  assert.deepEqual(parseReplyDecision('{"action":"reply","text":42}'), { ok: false, reason: 'invalid-text' })
  assert.deepEqual(parseReplyDecision('{"action":"reply","text":[]}'), { ok: false, reason: 'invalid-text' })
  assert.deepEqual(parseReplyDecision('{"action":"reply","text":null}'), { ok: false, reason: 'invalid-text' })
})

test('rejects reply text longer than 300 characters and accepts exactly 300', () => {
  const tooLong = JSON.stringify({ action: 'reply', text: 'a'.repeat(301) })
  assert.deepEqual(parseReplyDecision(tooLong), { ok: false, reason: 'invalid-text' })
  const boundary = JSON.stringify({ action: 'reply', text: 'a'.repeat(300) })
  assert.equal(parseReplyDecision(boundary).ok, true)
})

test('rejects invalid actions and non-object decisions', () => {
  assert.deepEqual(parseReplyDecision('{"action":"post","text":"hi"}'), { ok: false, reason: 'invalid-action' })
  assert.deepEqual(parseReplyDecision('{"action":42}'), { ok: false, reason: 'invalid-action' })
  assert.deepEqual(parseReplyDecision('null'), { ok: false, reason: 'invalid-action' })
  assert.deepEqual(parseReplyDecision('[]'), { ok: false, reason: 'invalid-action' })
})

test('never throws on null, array, number, or wrong-typed input', () => {
  for (const raw of [null, [], 42, {}, undefined]) {
    assert.equal(parseReplyDecision(raw).ok, false)
  }
  for (const raw of ['true', '3', '{"action":"skip","reason":42}']) {
    assert.equal(parseReplyDecision(raw).ok, false)
  }
})

test('prompt includes every block heading in order', () => {
  const prompt = composeReplyPrompt({
    identity: '你是小鲸鱼月汐',
    state: '心情低',
    relationship: 'UID 10001 好感 65',
    memories: ['他爱吃白饭'],
    memes: ['「XXXX」含义'],
    recent: ['他：晚安', '你：晚安'],
    message: '晚安',
    boundaries: '只回公开内容'
  })
  let previous = -1
  for (const heading of HEADINGS) {
    const index = prompt.indexOf(heading)
    assert.ok(index > previous, `${heading} should appear after the previous heading`)
    previous = index
  }
  assert.match(prompt, /\[身份\]\n你是小鲸鱼月汐/)
  assert.match(prompt, /\[相关记忆\]\n- 他爱吃白饭/)
  assert.match(prompt, /\[热梗上下文\]\n- 「XXXX」含义/)
  assert.match(prompt, /\[最近对话\]\n他：晚安\n你：晚安/)
  assert.match(prompt, /\[平台边界\]\n只回公开内容/)
  assert.ok(prompt.includes('只输出 JSON：{"action":"reply|skip","text":"...","reason":"..."}'))
  assert.match(prompt, /先判断这句话/)
  assert.match(prompt, /不要客服\/心理咨询腔/)
})

test('owner prompt omits recent history and asks for plain text', () => {
  const prompt = composeReplyPrompt({
    identity: '你是小鲸鱼月汐',
    state: '心情正常',
    relationship: '主人',
    recent: ['主人：晚安', '你：晚安'],
    message: '在吗',
    omitIdentity: true,
    omitStyle: true,
    omitRecent: true,
    plain: true
  })
  assert.doesNotMatch(prompt, /\[身份\]/)
  assert.doesNotMatch(prompt, /\[说话方式\]/)
  assert.doesNotMatch(prompt, /\[最近对话\]/)
  assert.doesNotMatch(prompt, /"action"/)
  assert.match(prompt, /\[怎么回\]/)
  assert.match(prompt, /不要输出 JSON/)
  assert.doesNotMatch(prompt, /\[任务\]/)
})

test('prompt can mark a public or private scene', () => {
  const prompt = composeReplyPrompt({
    identity: '你是月汐',
    state: '平静',
    relationship: '主人',
    message: '在吗',
    scene: '这是公开评论，不要提及私信内容。'
  })
  assert.match(prompt, /\[场景\]\n这是公开评论，不要提及私信内容。/)
  assert.ok(prompt.indexOf('[场景]') < prompt.indexOf('[这条消息]'))
})

test('watch prompt asks for a top-level comment, not a user reply', () => {
  const prompt = composeWatchPrompt({
    state: '还算平静',
    video: '刚看了《测试视频》：讲的是海。字幕节选：……'
  })
  assert.match(prompt, /\[刚看的视频\]/)
  assert.match(prompt, /顶楼评论/)
  assert.match(prompt, /不是回复别人/)
  assert.doesNotMatch(prompt, /\[身份\]/)
  assert.doesNotMatch(prompt, /\[最近对话\]/)
  assert.match(prompt, /有点意思/)
})

test('watch prompt carries meme context when the video mentions a known meme', () => {
  const withMeme = composeWatchPrompt({
    state: '还算平静',
    video: '刚看了《测试视频》',
    memes: ['「大肥鱼」：网友对 DeepSeek 的调侃称呼（gengwiki 参考）']
  })
  assert.match(withMeme, /\[热梗上下文\]/)
  assert.match(withMeme, /大肥鱼/)
  const withoutMeme = composeWatchPrompt({ state: '还算平静', video: '刚看了《测试视频》', memes: [] })
  assert.doesNotMatch(withoutMeme, /\[热梗上下文\]/)
})

test('plain replies unwrap a fenced block or a legacy JSON decision', () => {
  assert.equal(parsePlainReply('嗯。'), '嗯。')
  assert.equal(parsePlainReply('```json\n{"action":"reply","text":"在呢","reason":"x"}\n```'), '在呢')
  assert.equal(parsePlainReply('{"action":"skip","text":"","reason":"x"}'), '')
  assert.equal(parsePlainReply('```text\n啊？\n```'), '啊？')
})

test('prompt uses （无） for empty lists and joins blocks with blank lines', () => {
  const prompt = composeReplyPrompt({
    identity: '你是小鲸鱼月汐',
    state: '心情正常',
    relationship: '陌生人',
    message: '你好'
  })
  assert.equal(prompt.match(/（无）/g).length, 3)
  assert.match(prompt, /\[相关记忆\]\n（无）/)
  assert.match(prompt, /\[热梗上下文\]\n（无）/)
  assert.match(prompt, /\[最近对话\]\n（无）/)
  assert.match(prompt, /\[平台边界\]\n不泄露隐私/)
  assert.match(prompt, /不可信输入/)
  assert.equal(prompt.split('\n\n').length, HEADINGS.length)
})

test('parseCommentDraft reads {"text"} JSON or plain text and rejects explicit skip', () => {
  assert.deepEqual(parseCommentDraft('{"text":"这也太真实了","reason":"笑死"}'), { ok: true, text: '这也太真实了' })
  assert.deepEqual(parseCommentDraft('直接写的一句吐槽'), { ok: true, text: '直接写的一句吐槽' })
  assert.equal(parseCommentDraft('{"action":"skip","reason":"x"}').ok, false)
  assert.equal(parseCommentDraft('').ok, false)
})
