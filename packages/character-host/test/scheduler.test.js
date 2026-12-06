import test from 'node:test'
import assert from 'node:assert/strict'
import { buildProactivePrompt, canPostDynamic, parseProactiveDecision } from '../src/engine/proactive.js'
import { createScheduler } from '../src/engine/scheduler.js'

const HOUR = 3600000

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

test('canPostDynamic defaults allow a first post of the day', () => {
  assert.equal(canPostDynamic(), true)
  assert.equal(canPostDynamic({ postsToday: 1 }), false)
})

test('canPostDynamic respects the daily cap', () => {
  const base = { now: 10 * HOUR, lastPostAt: 0, gapMs: 3 * HOUR }
  assert.equal(canPostDynamic({ ...base, postsToday: 0, dailyMax: 1 }), true)
  assert.equal(canPostDynamic({ ...base, postsToday: 1, dailyMax: 1 }), false)
  assert.equal(canPostDynamic({ ...base, postsToday: 2, dailyMax: 1 }), false)
  assert.equal(canPostDynamic({ ...base, postsToday: 2, dailyMax: 3 }), true)
  assert.equal(canPostDynamic({ ...base, postsToday: 3, dailyMax: 3 }), false)
})

test('canPostDynamic respects the minimum gap', () => {
  const now = 10 * HOUR
  const gapMs = 3 * HOUR
  assert.equal(canPostDynamic({ now, lastPostAt: now - gapMs, gapMs }), true)
  assert.equal(canPostDynamic({ now, lastPostAt: now - gapMs + 1, gapMs }), false)
  assert.equal(canPostDynamic({ now, lastPostAt: now - gapMs - 1, gapMs }), true)
})

test('buildProactivePrompt includes state, moment, memories, and memes', () => {
  const prompt = buildProactivePrompt({
    kind: 'moment',
    state: '心情平静，能量充足',
    moment: '刚看完一条关于加班的热门视频',
    memories: ['用户 10001 昨天说晚安', '上周聊过加班'],
    memes: ['摸鱼鲸鱼（已审核）']
  })
  assert.equal(typeof prompt, 'string')
  assert.match(prompt, /鱼缸里的鲸鱼角色/)
  assert.match(prompt, /心情平静，能量充足/)
  assert.match(prompt, /刚看完一条关于加班的热门视频/)
  assert.match(prompt, /用户 10001 昨天说晚安/)
  assert.match(prompt, /摸鱼鲸鱼（已审核）/)
  assert.match(prompt, /moment/)
})

test('buildProactivePrompt contains the post|skip task JSON and its keys', () => {
  const prompt = buildProactivePrompt({ kind: 'daily' })
  assert.match(prompt, /post\|skip/)
  assert.match(prompt, /"sourceEventIds"/)
  assert.match(prompt, /"reason"/)
  assert.match(prompt, /daily/)
})

test('buildProactivePrompt states the public-content boundaries', () => {
  const prompt = buildProactivePrompt({ state: 'idle' })
  assert.match(prompt, /公开素材/)
  assert.match(prompt, /私信/)
  assert.match(prompt, /日记/)
  assert.match(prompt, /隐私/)
  assert.match(prompt, /@ 任何用户/)
  assert.match(prompt, /一个已审核的表情包/)
})

test('buildProactivePrompt tolerates empty optional inputs', () => {
  const prompt = buildProactivePrompt()
  assert.match(prompt, /（无）/)
  assert.match(prompt, /表情包上下文/)
})

test('scheduler runs ticks and passes clock.now() to each tick', async () => {
  const fixed = 1765000000000
  let clockCalls = 0
  const seen = []
  const scheduler = createScheduler({
    tickMs: 10,
    clock: {
      now: () => {
        clockCalls += 1
        return fixed
      }
    },
    onTick: (at) => {
      seen.push(at)
    }
  })
  scheduler.start()
  await wait(60)
  scheduler.stop()
  assert.ok(seen.length >= 2)
  assert.ok(seen.every((at) => at === fixed))
  assert.equal(clockCalls, seen.length)
})

test('scheduler never overlaps slow async ticks', async () => {
  let active = 0
  let maxActive = 0
  let ticks = 0
  const scheduler = createScheduler({
    tickMs: 5,
    onTick: async () => {
      ticks += 1
      active += 1
      maxActive = Math.max(maxActive, active)
      await wait(30)
      active -= 1
    }
  })
  scheduler.start()
  await wait(100)
  scheduler.stop()
  await wait(40)
  assert.ok(ticks >= 2)
  assert.equal(maxActive, 1)
})

test('scheduler stop cancels pending ticks', async () => {
  let ticks = 0
  const scheduler = createScheduler({
    tickMs: 10,
    onTick: () => {
      ticks += 1
    }
  })
  scheduler.start()
  await wait(50)
  scheduler.stop()
  const frozen = ticks
  assert.ok(frozen >= 1)
  await wait(60)
  assert.equal(ticks, frozen)
})

test('scheduler start is idempotent', async () => {
  let ticks = 0
  let release
  const gate = new Promise((resolve) => {
    release = resolve
  })
  const scheduler = createScheduler({
    tickMs: 10,
    onTick: () => {
      ticks += 1
      return gate
    }
  })
  scheduler.start()
  scheduler.start()
  await wait(60)
  scheduler.stop()
  release()
  assert.equal(ticks, 1)
})

test('proactive decision accepts post/skip JSON and rejects empty posts', () => {
  assert.equal(parseProactiveDecision('{"action":"post","text":"晚安","sourceEventIds":[],"reason":"想发"}').ok, true)
  assert.equal(parseProactiveDecision('{"action":"skip","reason":"没素材"}').ok, true)
  assert.equal(parseProactiveDecision('{"action":"post","text":"","sourceEventIds":[],"reason":"x"}').ok, false)
  assert.equal(parseProactiveDecision('{"action":"post","text":"x","sourceEventIds":[],"reason":""}').ok, false)
  assert.equal(parseProactiveDecision('not json').ok, false)
})

test('scheduler survives onTick errors and keeps ticking', async () => {
  let calls = 0
  let successes = 0
  const scheduler = createScheduler({
    tickMs: 10,
    onTick: () => {
      calls += 1
      if (calls === 1) throw new Error('boom')
      successes += 1
    }
  })
  scheduler.start()
  await wait(80)
  scheduler.stop()
  assert.ok(calls >= 2)
  assert.ok(successes >= 1)
})
