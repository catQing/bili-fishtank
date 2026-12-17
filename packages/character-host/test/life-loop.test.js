import test from 'node:test'
import assert from 'node:assert/strict'
import { parseLifeToolDecision, lifeToolCatalog } from '../src/life/protocol.js'
import { runLifeTurn } from '../src/life/loop.js'
import { buildLifePrompt } from '../src/life/prompt.js'

test('parseLifeToolDecision parses a tool call', () => {
  const d = parseLifeToolDecision('```json\n{"tool":"bili_browse","args":{"limit":5},"reason":"有点无聊"}\n```')
  assert.equal(d.ok, true)
  assert.equal(d.kind, 'tool')
  assert.equal(d.tool, 'bili_browse')
  assert.deepEqual(d.args, { limit: 5 })
  assert.equal(d.reason, '有点无聊')
  assert.equal(parseLifeToolDecision('not json').ok, false)
  assert.equal(parseLifeToolDecision('{"args":{}}').ok, false)
})

test('parseLifeToolDecision requires an idle reason and accepts done:true', () => {
  const idle = parseLifeToolDecision('{"tool":"idle","args":{"reason":"困了"}}')
  assert.equal(idle.ok, true)
  assert.equal(idle.kind, 'idle')
  assert.equal(idle.reason, '困了')
  assert.equal(parseLifeToolDecision('{"tool":"idle","args":{}}').ok, false)
  const done = parseLifeToolDecision('{"done":true,"reason":"今天到此为止"}')
  assert.equal(done.ok, true)
  assert.equal(done.kind, 'idle')
  assert.equal(done.reason, '今天到此为止')
})

test('lifeToolCatalog lists the core tools', () => {
  const text = lifeToolCatalog()
  for (const name of ['bili_browse', 'bili_watch', 'bili_comment', 'bili_share_dm', 'bili_share_comment', 'web_search', 'web_read', 'bili_dm', 'idle', 'remember', 'plan_reminder']) {
    assert.match(text, new RegExp(name))
  }
})

test('runLifeTurn runs a multi-step tool loop until idle', async () => {
  const asked = []
  const executed = []
  const replies = [
    '{"tool":"bili_browse","args":{"limit":5},"reason":"无聊"}',
    '{"tool":"bili_watch","args":{"bvid":"BV1Mr1ezGEva"},"reason":"看看"}',
    '{"tool":"idle","args":{"reason":"看完没什么想说的"}}'
  ]
  const result = await runLifeTurn({
    ask: async (prompt) => { asked.push(prompt); return replies.shift() },
    buildPrompt: ({ observations }) => `obs:${observations.length}`,
    executeTool: async (tool) => { executed.push(tool); return { ok: true, tool } },
    maxSteps: 5
  })
  assert.equal(result.ok, true)
  assert.equal(result.idleReason, '看完没什么想说的')
  assert.deepEqual(executed, ['bili_browse', 'bili_watch', 'idle'])
  assert.equal(asked.length, 3)
  assert.equal(asked[1], 'obs:1')
})

test('runLifeTurn stops at maxSteps when the model never idles', async () => {
  let calls = 0
  const result = await runLifeTurn({
    ask: async () => { calls += 1; return '{"tool":"bili_browse","args":{}}' },
    buildPrompt: () => 'p',
    executeTool: async () => ({ ok: true }),
    maxSteps: 2
  })
  assert.equal(result.ok, true)
  assert.equal(result.maxed, true)
  assert.equal(calls, 2)
  assert.equal(result.steps.length, 2)
})

test('runLifeTurn reports invalid model output', async () => {
  const result = await runLifeTurn({
    ask: async () => '我想看看视频',
    buildPrompt: () => 'p',
    executeTool: async () => ({ ok: true })
  })
  assert.equal(result.ok, false)
  assert.equal(result.reason, 'invalid-json')
})

test('buildLifePrompt includes status, quotas, tools and observations', () => {
  const prompt = buildLifePrompt({
    identity: '你是小鲸鱼月汐',
    now: Date.parse('2026-12-16T10:00:00Z'),
    drives: { energy: 0.5, social: 0.7, boredom: 0.8, curiosity: 0.5 },
    quotas: { comments: { used: 3, max: 200 }, shares: { used: 1, max: 6 } },
    recentActions: [{ at: Date.parse('2026-12-16T09:00:00Z'), type: 'watch', detail: '《测试》' }],
    watched: { bvid: 'BV1Mr1ezGEva', title: '测试视频' },
    intentions: [{ what: '晚点跟主人说那个锤子视频' }],
    lessons: ['旧视频别重复评论，先 bili_browse 挑 commented=false 的'],
    observations: [{ tool: 'bili_watch', args: { bvid: 'BV1' }, result: { ok: true, title: '测试视频' } }]
  })
  assert.match(prompt, /有点无聊/)
  assert.match(prompt, /评论 3\/200/)
  assert.match(prompt, /《测试视频》/)
  assert.match(prompt, /你之前打算做的/)
  assert.match(prompt, /你的经验/)
  assert.match(prompt, /旧视频别重复评论/)
  assert.match(prompt, /bili_dm/)
  assert.match(prompt, /刚刚的动作和结果/)
  assert.match(prompt, /bili_browse/)
  assert.match(prompt, /idle/)
})
