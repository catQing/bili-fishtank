import test from 'node:test'
import assert from 'node:assert/strict'
import { initialLifeState, initialUserProfile } from '../src/store/state.js'
import { processInbox, extractText } from '../src/engine/pipeline.js'

function event(overrides = {}) {
  return {
    eventId: 'e1',
    type: 'comment.received',
    occurredAt: '2026-12-06T01:20:00+08:00',
    actor: { uid: '10001' },
    target: { kind: 'video', oid: '117710809734696', bvid: 'BV1Mr1ezGEva', root: '0', parent: '0', type: 1 },
    payload: { text: '你真的很可爱' },
    ...overrides
  }
}

function memoryInbox(events) {
  return { async pending() { return events } }
}

const NOW = Date.parse('2026-12-06T02:00:00+08:00')
const config = { ownerUid: '9', identity: '你是小鲸鱼月汐' }

test('extractText understands strings, handles, content arrays, and message wrappers', async () => {
  assert.equal(await extractText('hello'), 'hello')
  assert.equal(await extractText({ text: 'a' }), 'a')
  assert.equal(await extractText({ result: Promise.resolve({ content: [{ type: 'text', text: 'b' }] }) }), 'b')
  assert.equal(await extractText({ message: { content: [{ type: 'text', text: 'c' }] } }), 'c')
  assert.equal(await extractText([{ text: 'd' }, 'e']), 'd\ne')
})

test('pipeline replies to a friendly comment and records the decision', async () => {
  const sent = []
  const persisted = []
  const result = await processInbox({
    inbox: memoryInbox([event()]),
    life: initialLifeState(),
    users: {},
    session: { prompt: async () => '{"action":"reply","text":"谢谢，你也可爱","reason":"友好"}' },
    dispatcher: { sendComment: async (input) => { sent.push(input); return { ok: true, data: { rpid: '1' } } } },
    config,
    now: NOW,
    random: () => 0,
    now: Date.parse('2026-12-06T02:00:00+08:00'),
    persist: (state) => persisted.push(state)
  })

  assert.equal(result.replies, 1)
  assert.equal(result.users['10001'].affinity, 57)
  assert.equal(result.life.handledEvents.includes('e1'), true)
  assert.equal(sent.length, 1)
  assert.equal(sent[0].message, '谢谢，你也可爱')
  assert.equal(sent[0].oid, '117710809734696')
  assert.ok(persisted.length >= 1)
})

test('pipeline injects recalled memories and approved memes into the prompt', async () => {
  let prompt = ''
  await processInbox({
    inbox: memoryInbox([event({ eventId: 'e5', payload: { text: '最近加班好累' } })]),
    life: initialLifeState(),
    users: {},
    session: { prompt: async (value) => { prompt = value; return '{"action":"skip","reason":"累"}' } },
    dispatcher: null,
    config,
    now: NOW,
    random: () => 0,
    memories: [{
      id: 'm1',
      uid: '10001',
      type: 'episodic',
      text: '他最近经常加班',
      status: 'active',
      createdAt: '2026-12-06T00:00:00+08:00'
    }],
    memes: [{ term: 'yyds', meaning: '永远的神', riskLevel: 'low', status: 'approved' }]
  })
  assert.match(prompt, /他最近经常加班/)
  assert.match(prompt, /yyds/)
})

test('pipeline looks up an unknown meme and injects it into the prompt', async () => {
  let prompt = ''
  let lookedUp = ''
  await processInbox({
    inbox: memoryInbox([event({ eventId: 'meme-wiki', payload: { text: '你这扎啤小鱼' } })]),
    life: initialLifeState(),
    users: {},
    session: { prompt: async (value) => { prompt = value; return '{"action":"skip","reason":"x"}' } },
    dispatcher: null,
    config,
    now: NOW,
    random: () => 0,
    lookupMeme: async (text) => {
      lookedUp = text
      return { term: '扎啤', meaning: 'sb的意思', usage: '有人犯傻 犯蠢', heat: 709, sources: ['gengwiki', 'cnmeme'] }
    }
  })
  assert.equal(lookedUp, '你这扎啤小鱼')
  assert.match(prompt, /「扎啤」：sb的意思；用法：有人犯傻 犯蠢（gengwiki \+ cnmeme 参考）/)
})

test('pipeline records a meme only when the reply uses it', async () => {
  const used = []
  await processInbox({
    inbox: memoryInbox([event({ eventId: 'meme-used', payload: { text: '你这扎啤小鱼' } })]),
    life: initialLifeState(),
    users: {},
    session: { prompt: async () => '{"action":"reply","text":"清建国是谁啊？","reason":"接梗"}' },
    dispatcher: { sendComment: async () => ({ ok: true }) },
    config,
    now: NOW,
    random: () => 0,
    lookupMeme: async () => ({ term: '扎啤', meaning: 'x', usage: 'y', sources: ['gengwiki'], markers: ['扎啤', '建国'] }),
    onMemeUsed: async (meme) => { used.push(meme.term) }
  })
  assert.deepEqual(used, ['扎啤'])
})

test('pipeline does not record a meme when the reply does not use it', async () => {
  const used = []
  await processInbox({
    inbox: memoryInbox([event({ eventId: 'meme-unused', payload: { text: '你这扎啤小鱼' } })]),
    life: initialLifeState(),
    users: {},
    session: { prompt: async () => '{"action":"reply","text":"今天有点累","reason":"不接"}' },
    dispatcher: { sendComment: async () => ({ ok: true }) },
    config,
    now: NOW,
    random: () => 0,
    lookupMeme: async () => ({ term: '扎啤', meaning: 'x', usage: 'y', sources: ['gengwiki'] }),
    onMemeUsed: async (meme) => { used.push(meme.term) }
  })
  assert.deepEqual(used, [])
})

test('pipeline can use an async vector recall instead of keyword recall', async () => {
  let prompt = ''
  await processInbox({
    inbox: memoryInbox([event({ eventId: 'e6', payload: { text: '随便聊聊' } })]),
    life: initialLifeState(),
    users: {},
    session: { prompt: async (value) => { prompt = value; return '{"action":"skip","reason":"x"}' } },
    dispatcher: null,
    config,
    now: NOW,
    random: () => 0,
    memoryRecall: async () => [{ type: 'fact', text: '向量召回的白色饭碗' }]
  })
  assert.match(prompt, /向量召回的白色饭碗/)
})

test('reply prompt budget prevents a backlog from causing a model-call burst', async () => {
  let prompts = 0
  const events = [
    event({ eventId: 'b1', payload: { text: '晚安' } }),
    event({ eventId: 'b2', payload: { text: '晚安呀' } }),
    event({ eventId: 'b3', payload: { text: '晚安哦' } })
  ]
  const result = await processInbox({
    inbox: memoryInbox(events),
    life: initialLifeState(),
    users: {},
    session: { prompt: async () => { prompts += 1; return '{"action":"skip","reason":"x"}' } },
    dispatcher: null,
    config,
    now: NOW,
    random: () => 0,
    maxPrompts: 1
  })
  assert.equal(prompts, 1)
  assert.equal(result.life.handledEvents.length, 3)
})

test('low energy and low social mood make her quieter', async () => {
  let prompts = 0
  const life = initialLifeState()
  life.mood.energy = 0
  life.mood.social = 0
  const result = await processInbox({
    inbox: memoryInbox([event({ eventId: 'e7' })]),
    life,
    users: {},
    session: { prompt: async () => { prompts += 1; return '{"action":"skip","reason":"x"}' } },
    dispatcher: null,
    config,
    now: NOW,
    random: () => 0.9
  })
  assert.equal(prompts, 0)
  assert.equal(result.life.handledEvents.includes('e7'), true)
})

test('owner messages bypass the mood-based quiet gate', async () => {
  let prompts = 0
  const life = initialLifeState()
  life.mood.energy = 0
  life.mood.social = 0
  await processInbox({
    inbox: memoryInbox([event({ eventId: 'e8', payload: { text: '在吗' } })]),
    life,
    users: {},
    session: { prompt: async () => { prompts += 1; return '{"action":"skip","reason":"x"}' } },
    dispatcher: null,
    config: { ...config, ownerUid: '10001' },
    now: NOW,
    random: () => 0.99
  })
  assert.equal(prompts, 1)
})

test('autonomous hot comments no longer trigger proactive replies', async () => {
  let prompts = 0
  const life = initialLifeState()
  life.lastWatched = { bvid: 'BV1Mr1ezGEva', title: 'x', watchedAt: NOW }
  const result = await processInbox({
    inbox: memoryInbox([event({ eventId: 'auto1', payload: { text: '\u8fd9\u4e2a\u89c6\u9891\u771f\u597d\u770b', autonomous: true } })]),
    life,
    users: {},
    session: { prompt: async () => { prompts += 1; return '{"action":"reply","text":"x","reason":"x"}' } },
    dispatcher: { sendComment: async () => ({ ok: true }) },
    config,
    now: NOW,
    random: () => 0
  })
  assert.equal(prompts, 0)
  assert.equal(result.replies, 0)
  assert.equal(result.life.handledEvents.includes('auto1'), true)
})

test('autonomous comments never reply even when the video is no longer current', async () => {
  let prompts = 0
  const life = initialLifeState()
  life.lastWatched = { bvid: 'BV_other', title: 'x', watchedAt: NOW }
  await processInbox({
    inbox: memoryInbox([event({ eventId: 'auto2', payload: { text: '\u8fd9\u4e2a\u89c6\u9891\u771f\u597d\u770b', autonomous: true } })]),
    life,
    users: {},
    session: { prompt: async () => { prompts += 1; return '{"action":"skip","reason":"x"}' } },
    dispatcher: null,
    config,
    now: NOW,
    random: () => 0
  })
  assert.equal(prompts, 0)
})

test('observed comments update state without triggering a reply', async () => {
  let prompts = 0
  const result = await processInbox({
    inbox: memoryInbox([event({ eventId: 'obs1', payload: { text: '这个视频真好看', observedOnly: true } })]),
    life: initialLifeState(),
    users: {},
    session: { prompt: async () => { prompts += 1; return '{"action":"reply","text":"x","reason":"x"}' } },
    dispatcher: null,
    config,
    now: NOW,
    random: () => 0
  })
  assert.equal(prompts, 0)
  assert.equal(result.life.handledEvents.includes('obs1'), true)
  assert.equal(result.users['10001'].interactions, 1)
})

test('daytime quiet hours suppress non-owner replies', async () => {
  let prompts = 0
  const result = await processInbox({
    inbox: memoryInbox([event({ eventId: 'e9', payload: { text: '早上好' } })]),
    life: initialLifeState(),
    users: {},
    session: { prompt: async () => { prompts += 1; return '{"action":"reply","text":"早","reason":"x"}' } },
    dispatcher: null,
    config,
    now: Date.parse('2026-12-06T06:00:00+08:00'),
    random: () => 0
  })
  assert.equal(prompts, 0)
  assert.equal(result.life.handledEvents.includes('e9'), true)
})

test('pipeline never prompts for harassment and still marks it handled', async () => {
  let prompts = 0
  const result = await processInbox({
    inbox: memoryInbox([event({ eventId: 'e2', payload: { text: '你就是个废物' } })]),
    life: initialLifeState(),
    users: {},
    session: { prompt: async () => { prompts += 1; return '' } },
    dispatcher: null,
    config
  })

  assert.equal(prompts, 0)
  assert.equal(result.replies, 0)
  assert.equal(result.life.handledEvents.includes('e2'), true)
  assert.ok(result.users['10001'].affinity < 55)
})

test('pipeline does not send when the model output is not valid JSON', async () => {
  let sends = 0
  const result = await processInbox({
    inbox: memoryInbox([event({ eventId: 'e3' })]),
    life: initialLifeState(),
    users: {},
    session: { prompt: async () => '我觉得可以回一句' },
    dispatcher: { sendComment: async () => { sends += 1; return { ok: true } } },
    config,
    now: NOW,
    random: () => 0
  })

  assert.equal(sends, 0)
  assert.equal(result.replies, 0)
  assert.equal(result.life.handledEvents.includes('e3'), true)
})

test('pipeline replies to non-owner DMs', async () => {
  let prompts = 0
  const sent = []
  const result = await processInbox({
    inbox: memoryInbox([event({
      eventId: 'e4',
      type: 'dm.received',
      occurredAt: '2026-12-06T01:59:30+08:00',
      target: { kind: 'dm', oid: '10001', type: 1 },
      payload: { text: '晚安' }
    })]),
    life: initialLifeState(),
    users: {},
    session: { prompt: async () => { prompts += 1; return '{"action":"reply","text":"晚安","reason":"回应"}' } },
    dispatcher: { sendDm: async (input) => { sent.push(input); return { ok: true } } },
    config,
    now: NOW,
    random: () => 0
  })

  assert.equal(prompts, 1)
  assert.equal(sent[0].toUid, '10001')
  assert.equal(result.life.dmRepliesToday, 1)
  assert.equal(result.users['10001'].dmRepliesToday, 1)
  assert.equal(result.life.handledEvents.includes('e4'), true)
})

test('pipeline respects the per-UID daily DM cap', async () => {
  let prompts = 0
  const profile = initialUserProfile('10001')
  profile.dmDay = '2026-12-06'
  profile.dmRepliesToday = 5
  const result = await processInbox({
    inbox: memoryInbox([event({
      eventId: 'e4cap',
      type: 'dm.received',
      occurredAt: '2026-12-06T01:59:30+08:00',
      target: { kind: 'dm', oid: '10001', type: 1 },
      payload: { text: '在吗' }
    })]),
    life: initialLifeState(),
    users: { 10001: profile },
    session: { prompt: async () => { prompts += 1; return '{"action":"reply","text":"在","reason":"x"}' } },
    dispatcher: { sendDm: async () => ({ ok: true }) },
    config: { ...config, dmReplyDailyMaxPerUser: 5 },
    now: NOW,
    random: () => 0
  })

  assert.equal(prompts, 0)
  assert.equal(result.users['10001'].dmRepliesToday, 5)
})

test('pipeline drops a stale DM backlog without replying', async () => {
  let prompts = 0
  const result = await processInbox({
    inbox: memoryInbox([event({
      eventId: 'stale-dm',
      type: 'dm.received',
      occurredAt: '2026-12-06T01:40:00+08:00',
      target: { kind: 'dm', oid: '10001', type: 1 },
      payload: { text: '很久以前的旧消息' }
    })]),
    life: initialLifeState(),
    users: {},
    session: { prompt: async () => { prompts += 1; return '{"action":"reply","text":"不该回","reason":"x"}' } },
    dispatcher: { sendDm: async () => ({ ok: true }) },
    config,
    now: NOW,
    random: () => 0
  })

  assert.equal(prompts, 0)
  assert.equal(result.replies, 0)
  assert.equal(result.life.handledEvents.includes('stale-dm'), true)
})

test('split DM uses the UID session with a plain private prompt', async () => {
  let prompt = ''
  let seenUid = ''
  const sent = []
  const result = await processInbox({
    inbox: memoryInbox([event({
      eventId: 'e11',
      type: 'dm.received',
      occurredAt: '2026-12-06T01:59:30+08:00',
      actor: { uid: '10001' },
      target: { kind: 'dm', oid: '10001', type: 1 },
      payload: { text: '在吗' }
    })]),
    life: initialLifeState(),
    users: {},
    session: { prompt: async () => { throw new Error('legacy session must not be used') } },
    sessionFor: (uid) => {
      seenUid = uid
      return { prompt: async (value) => { prompt = value; return '在呢。' } }
    },
    mode: 'split',
    dispatcher: {
      sendDm: async (input) => { sent.push(input); return { ok: true, data: { msgKey: 'm1' } } }
    },
    config: { ...config, ownerUid: '10001' },
    now: NOW,
    random: () => 0
  })

  assert.equal(result.replies, 1)
  assert.equal(seenUid, '10001')
  assert.equal(sent[0].message, '在呢。')
  assert.doesNotMatch(prompt, /\[身份\]/)
  assert.doesNotMatch(prompt, /\[说话方式\]/)
  assert.doesNotMatch(prompt, /\[最近对话\]/)
  assert.doesNotMatch(prompt, /"action"/)
  assert.match(prompt, /\[场景\]\n这是私信/)
  assert.match(prompt, /\[怎么回\]/)
  assert.match(prompt, /\[这条消息\]\n在吗/)
  assert.deepEqual(result.users['10001'].dialogue.map((turn) => turn.text), ['在吗', '在呢。'])
})

test('split comment uses the UID session with a public scene and JSON contract', async () => {
  let prompt = ''
  let seenUid = ''
  const sent = []
  const result = await processInbox({
    inbox: memoryInbox([event({ eventId: 'e12' })]),
    life: initialLifeState(),
    users: {},
    session: { prompt: async () => { throw new Error('legacy session must not be used') } },
    sessionFor: (uid) => {
      seenUid = uid
      return { prompt: async (value) => { prompt = value; return '{"action":"reply","text":"谢谢，你也可爱","reason":"友好"}' } }
    },
    mode: 'split',
    videoContext: { bvid: 'BV1Mr1ezGEva', summary: '视频讲了深海和鲸鱼。' },
    dispatcher: {
      sendComment: async (input) => { sent.push(input); return { ok: true, data: { rpid: '1' } } }
    },
    config,
    now: NOW,
    random: () => 0
  })

  assert.equal(result.replies, 1)
  assert.equal(seenUid, '10001')
  assert.equal(sent.length, 1)
  assert.equal(sent[0].message, '谢谢，你也可爱')
  assert.match(prompt, /\[正在看的视频\]\n视频讲了深海和鲸鱼。/)
  assert.match(prompt, /\[场景\]\n这是公开评论，很多人能看到；不要提及私信内容。/)
  assert.doesNotMatch(prompt, /\[身份\]/)
  assert.doesNotMatch(prompt, /\[最近对话\]/)
  assert.match(prompt, /\[任务\]/)
})

test('pipeline replies to the owner over DM', async () => {
  const sent = []
  const result = await processInbox({
    inbox: memoryInbox([event({
      eventId: 'e10',
      type: 'dm.received',
      occurredAt: '2026-12-06T01:59:30+08:00',
      target: { kind: 'dm', oid: '10001', type: 1 },
      payload: { text: '晚安' }
    })]),
    life: initialLifeState(),
    users: {},
    session: { prompt: async () => '{"action":"reply","text":"晚安","reason":"回应"}' },
    dispatcher: {
      sendDm: async (input) => { sent.push(input); return { ok: true, data: { msgKey: 'm1' } } }
    },
    config: { ...config, ownerUid: '10001' },
    now: NOW,
    random: () => 0
  })

  assert.equal(result.replies, 1)
  assert.equal(sent.length, 1)
  assert.equal(sent[0].toUid, '10001')
  assert.equal(result.life.dmRepliesToday, 1)
})

test('direct mentions bypass quiet hours and the random gate', async () => {
  let prompts = 0
  const sent = []
  const result = await processInbox({
    inbox: memoryInbox([event({ eventId: 'direct1', payload: { text: '@\u5c0f\u9cb8\u9c7c\u6708\u6c50 \u5728\u5417', direct: true } })]),
    life: initialLifeState(),
    users: {},
    session: { prompt: async () => { prompts += 1; return '{"action":"reply","text":"\u5728\u7684","reason":"\u6709\u4eba\u627e"}' } },
    dispatcher: { sendComment: async (input) => { sent.push(input); return { ok: true } } },
    config,
    now: Date.parse('2026-12-06T06:00:00+08:00'),
    random: () => 0.99
  })
  assert.equal(prompts, 1)
  assert.equal(result.replies, 1)
  assert.equal(sent.length, 1)
  assert.equal(sent[0].root, '0')
  assert.equal(sent[0].parent, '0')
})

test('direct mentions use maxMentionAgeMs instead of maxCommentAgeMs', async () => {
  let prompts = 0
  const session = { prompt: async () => { prompts += 1; return '{"action":"skip","reason":"x"}' } }
  // occurredAt 2026-12-06T01:20+08:00 → 22.7h 后：超过评论 6h，但在 24h 提及窗口内
  await processInbox({
    inbox: memoryInbox([event({ eventId: 'old1', payload: { text: 'hi', direct: true } })]),
    life: initialLifeState(),
    users: {},
    session,
    dispatcher: null,
    config,
    now: Date.parse('2026-12-07T00:00:00+08:00'),
    random: () => 0
  })
  assert.equal(prompts, 1)
  // 超过 24h → 丢弃
  await processInbox({
    inbox: memoryInbox([event({ eventId: 'old2', payload: { text: 'hi', direct: true } })]),
    life: initialLifeState(),
    users: {},
    session,
    dispatcher: null,
    config,
    now: Date.parse('2026-12-07T02:00:00+08:00'),
    random: () => 0
  })
  assert.equal(prompts, 1)
})

test('owner comment replies accept plain text from the owner chat session', async () => {
  let prompt = ''
  const sent = []
  const result = await processInbox({
    inbox: memoryInbox([event({ eventId: 'own1', actor: { uid: '9' }, payload: { text: '@\u5c0f\u9cb8\u9c7c\u6708\u6c50 \u8fd9\u671f\u795e\u4e86\u55b5', direct: true } })]),
    life: initialLifeState(),
    users: {},
    session: { prompt: async () => { throw new Error('legacy session must not be used') } },
    sessionFor: (uid) => ({ prompt: async (value) => { prompt = value; return '\u55ef\uff0c\u55ef\uff0c\u6536\u5230\u4e86\u3002' } }),
    mode: 'split',
    dispatcher: { sendComment: async (input) => { sent.push(input); return { ok: true } } },
    config: { ...config, ownerUid: '9' },
    now: NOW,
    random: () => 0.99
  })
  assert.equal(result.replies, 1)
  assert.equal(sent.length, 1)
  assert.equal(sent[0].message, '\u55ef\uff0c\u55ef\uff0c\u6536\u5230\u4e86\u3002')
  assert.equal(sent[0].oid, '117710809734696')
  assert.match(prompt, /\[\u600e\u4e48\u56de\]/)
  assert.doesNotMatch(prompt, /"action"/)
})

test('owner DM replies still accept plain text in split mode', async () => {
  const sent = []
  const result = await processInbox({
    inbox: memoryInbox([event({
      eventId: 'own2',
      type: 'dm.received',
      occurredAt: '2026-12-06T01:59:30+08:00',
      actor: { uid: '9' },
      target: { kind: 'dm', oid: '9', type: 1 },
      payload: { text: 'hi' }
    })]),
    life: initialLifeState(),
    users: {},
    session: { prompt: async () => { throw new Error('legacy session must not be used') } },
    sessionFor: () => ({ prompt: async () => '\u55ef\u3002' }),
    mode: 'split',
    dispatcher: { sendDm: async (input) => { sent.push(input); return { ok: true } }, sendComment: async () => ({ ok: true }) },
    config: { ...config, ownerUid: '9' },
    now: NOW,
    random: () => 0
  })
  assert.equal(result.replies, 1)
  assert.equal(sent[0].toUid, '9')
  assert.equal(sent[0].message, '\u55ef\u3002')
})

test('direct video mention resolves the video context before replying', async () => {
  let prompt = ''
  let calls = 0
  const result = await processInbox({
    inbox: memoryInbox([event({ eventId: 'rv1', payload: { text: '@小鲸鱼月汐 这期神了喵', direct: true } })]),
    life: initialLifeState(),
    users: {},
    session: { prompt: async () => { throw new Error('legacy session must not be used') } },
    sessionFor: () => ({ prompt: async (value) => { prompt = value; return '{"action":"reply","text":"好耶","reason":"x"}' } }),
    mode: 'split',
    resolveVideoContext: async (ev) => { calls += 1; return '《测试视频》\n简介：讲深海' },
    dispatcher: { sendComment: async () => ({ ok: true }) },
    config,
    now: NOW,
    random: () => 0
  })
  assert.equal(calls, 1)
  assert.equal(result.replies, 1)
  assert.match(prompt, /\[正在看的视频\]\n《测试视频》/)
})

test('resolveVideoContext is not called when the video is already the last watched one', async () => {
  let calls = 0
  const life = initialLifeState()
  life.lastWatched = { bvid: 'BV1Mr1ezGEva', summary: '刚看过的视频摘要', watchedAt: NOW }
  let prompt = ''
  await processInbox({
    inbox: memoryInbox([event({ eventId: 'rv2', payload: { text: '@小鲸鱼月汐 这期神了喵', direct: true } })]),
    life,
    users: {},
    session: { prompt: async () => '' },
    sessionFor: () => ({ prompt: async (value) => { prompt = value; return '{"action":"reply","text":"好耶","reason":"x"}' } }),
    mode: 'split',
    videoContext: life.lastWatched,
    resolveVideoContext: async () => { calls += 1; return '不该用到的' },
    dispatcher: { sendComment: async () => ({ ok: true }) },
    config,
    now: NOW,
    random: () => 0
  })
  assert.equal(calls, 0)
  assert.match(prompt, /刚看过的视频摘要/)
})

test('owner DMs ignore the per-user daily cap', async () => {
  let prompts = 0
  const profile = initialUserProfile('9')
  profile.dmDay = '2026-12-06'
  profile.dmRepliesToday = 5
  const life = initialLifeState()
  life.dmDay = '2026-12-06'
  life.dmRepliesToday = 1
  const result = await processInbox({
    inbox: memoryInbox([event({
      eventId: 'e4owner',
      type: 'dm.received',
      actor: { uid: '9' },
      occurredAt: '2026-12-06T01:59:30+08:00',
      target: { kind: 'dm', oid: '9', type: 1 },
      payload: { text: '在吗' }
    })]),
    life,
    users: { 9: profile },
    session: { prompt: async () => { prompts += 1; return '{"action":"reply","text":"在","reason":"x"}' } },
    dispatcher: { sendDm: async () => ({ ok: true }) },
    config: { ...config, dmReplyDailyMaxPerUser: 5 },
    now: NOW,
    random: () => 0
  })
  assert.equal(prompts, 1)
  assert.equal(result.replies, 1)
  assert.equal(result.users['9'].dmRepliesToday, 6)
})

test('a failing turn leaves the DM event for a retry instead of dropping it', async () => {
  const life = initialLifeState()
  const result = await processInbox({
    inbox: memoryInbox([event({
      eventId: 'e4retry',
      type: 'dm.received',
      actor: { uid: '10001' },
      occurredAt: '2026-12-06T01:59:30+08:00',
      target: { kind: 'dm', oid: '10001', type: 1 },
      payload: { text: '在吗' }
    })]),
    life,
    users: {},
    session: { prompt: async () => { throw new Error('turn error: Incomplete JSON segment at the end') } },
    dispatcher: { sendDm: async () => ({ ok: true }) },
    config,
    now: NOW,
    random: () => 0
  })
  assert.equal(result.life.handledEvents.includes('e4retry'), false)
  assert.equal(result.life.eventFailures.e4retry, 1)
})

test('an event is given up after three failed attempts', async () => {
  const life = initialLifeState()
  life.eventFailures = { e4give: 2 }
  const result = await processInbox({
    inbox: memoryInbox([event({
      eventId: 'e4give',
      type: 'dm.received',
      actor: { uid: '10001' },
      occurredAt: '2026-12-06T01:59:30+08:00',
      target: { kind: 'dm', oid: '10001', type: 1 },
      payload: { text: '在吗' }
    })]),
    life,
    users: {},
    session: { prompt: async () => { throw new Error('turn error: boom') } },
    dispatcher: { sendDm: async () => ({ ok: true }) },
    config,
    now: NOW,
    random: () => 0
  })
  assert.equal(result.life.handledEvents.includes('e4give'), true)
  assert.equal(result.life.eventFailures.e4give, 3)
})
