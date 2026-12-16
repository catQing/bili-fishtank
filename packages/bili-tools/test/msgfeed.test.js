import test from 'node:test'
import assert from 'node:assert/strict'
import { EventEnvelopeSchema } from '@fishtank/shared'
import { normalizeMsgfeedItem, readMsgfeed, resolveReplyTarget } from '../src/commands/msgfeed.js'

const atTop = {
  id: 1224877738827798,
  user: { mid: 504642829, nickname: 'owner' },
  item: {
    type: 'reply',
    business: '评论',
    business_id: 1,
    uri: 'https://www.bilibili.com/video/BV1rQyAzgESx',
    subject_id: 117772751213874,
    root_id: 0,
    target_id: 0,
    source_id: 327144075648,
    source_content: '@小鲸鱼月汐 这期神了喵',
    native_uri: 'bilibili://video/117772751213874?page=0&comment_root_id=327144075648'
  },
  at_time: 1797351197
}

const atThread = {
  id: 1218850012430344,
  user: { mid: 504642829, nickname: 'owner' },
  item: {
    business_id: 1,
    uri: 'https://www.bilibili.com/video/BV1Q4kpz3Eh3',
    subject_id: 117727167513836,
    root_id: 0,
    target_id: 322271324321,
    source_id: 326318060224,
    source_content: '@小鲸鱼月汐 这条我认',
    native_uri: 'bilibili://video/117727167513836?page=0&comment_root_id=322271324321&comment_secondary_id=326318060224'
  },
  at_time: 1796632636
}

const replyItem = {
  id: 1216860553224193,
  user: { mid: 1344975804, nickname: 'someone' },
  item: {
    business_id: 1,
    uri: 'https://www.bilibili.com/video/BV1qbn16kEFh',
    subject_id: 117483059026829,
    root_id: 322180300864,
    target_id: 322194490225,
    source_id: 326030820752,
    source_content: '回复 @清寒的大肥鱼 : 我chony，，一个月了[笑哭]',
    native_uri: 'bilibili://video/117483059026829?page=0&comment_root_id=322180300864&comment_secondary_id=326030820752'
  },
  reply_time: 1796395481
}

const jsonResponse = (body) => new Response(JSON.stringify(body), { status: 200 })

test('normalizeMsgfeedItem turns a top-level @ into a direct comment.received event', () => {
  const event = normalizeMsgfeedItem(atTop, { kind: 'at', traceId: 'trace_1' })
  assert.equal(event.type, 'comment.received')
  assert.equal(event.actor.uid, '504642829')
  assert.equal(event.target.kind, 'video')
  assert.equal(event.target.oid, '117772751213874')
  assert.equal(event.target.bvid, 'BV1rQyAzgESx')
  assert.equal(event.target.root, '327144075648')
  assert.equal(event.target.parent, '327144075648')
  assert.equal(event.target.type, 1)
  assert.equal(event.payload.text, '@小鲸鱼月汐 这期神了喵')
  assert.equal(event.payload.direct, true)
  assert.equal(event.payload.via, 'at')
  assert.equal(event.dedupeKey, 'bilibili:comment:117772751213874:327144075648')
  assert.equal(event.rawRef, null)
  assert.equal(EventEnvelopeSchema.safeParse(event).success, true)
})

test('a @ posted inside a thread replies under the right root and parent', () => {
  const event = normalizeMsgfeedItem(atThread, { kind: 'at', traceId: 'trace_1' })
  assert.equal(event.target.root, '322271324321')
  assert.equal(event.target.parent, '326318060224')
  assert.equal(EventEnvelopeSchema.safeParse(event).success, true)
})

test('a reply notification points at the new reply itself', () => {
  const event = normalizeMsgfeedItem(replyItem, { kind: 'reply', traceId: 'trace_1' })
  assert.equal(event.target.root, '322180300864')
  assert.equal(event.target.parent, '326030820752')
  assert.equal(event.payload.via, 'reply')
  assert.equal(event.payload.direct, true)
  assert.equal(event.payload.rpid, '326030820752')
  assert.equal(EventEnvelopeSchema.safeParse(event).success, true)
})

test('resolveReplyTarget falls back to item fields when native_uri is absent', () => {
  assert.deepEqual(
    resolveReplyTarget({}, { sourceId: '11', rootId: '0', targetId: '0' }),
    { root: '11', parent: '11' }
  )
  assert.deepEqual(
    resolveReplyTarget({}, { sourceId: '11', rootId: '0', targetId: '22' }),
    { root: '22', parent: '11' }
  )
  assert.deepEqual(
    resolveReplyTarget({}, { sourceId: '11', rootId: '33', targetId: '22' }),
    { root: '33', parent: '11' }
  )
})

test('normalizeMsgfeedItem rejects non-video, malformed and timeless items', () => {
  const cases = [
    ['business_id', { ...atTop, item: { ...atTop.item, business_id: 17 } }],
    ['uri', { ...atTop, item: { ...atTop.item, uri: 'https://www.bilibili.com/opus/123' } }],
    ['user.mid', { ...atTop, user: {} }],
    ['time', { ...atTop, at_time: undefined }],
    ['time', { ...replyItem, reply_time: 0 }]
  ]
  for (const [field, raw] of cases) {
    assert.throws(
      () => normalizeMsgfeedItem(raw, { kind: 'at', traceId: 'trace_1' }),
      (error) => error.code === 'BAD_MSG' && error.details?.field === field,
      `expected BAD_MSG for ${field}`
    )
  }
  assert.throws(
    () => normalizeMsgfeedItem(null, { kind: 'at', traceId: 'trace_1' }),
    (error) => error.code === 'BAD_MSG'
  )
})

test('readMsgfeed calls the right endpoint, forwards paging and skips bad items', async () => {
  const urls = []
  const fetchImpl = async (url) => {
    urls.push(String(url))
    return jsonResponse({ code: 0, data: { items: [atTop, { bad: true }, atThread], cursor: { is_end: false } } })
  }
  const result = await readMsgfeed({ kind: 'at', ps: 20, pn: 1, cookie: 'SESSDATA=x', fetchImpl })
  assert.equal(result.ok, true)
  assert.equal(result.data.events.length, 2)
  assert.equal(result.data.skipped, 1)
  const url = new URL(urls[0])
  assert.equal(url.pathname, '/x/msgfeed/at')
  assert.equal(url.searchParams.get('ps'), '20')
  assert.equal(url.searchParams.get('pn'), '1')
  assert.equal(url.searchParams.get('platform'), 'web')
  assert.equal(url.searchParams.get('mobi_app'), 'web')
})

test('readMsgfeed rejects invalid kind, ps and pn before fetching', async () => {
  let calls = 0
  const fetchImpl = async () => { calls += 1; return jsonResponse({ code: 0, data: { items: [] } }) }
  for (const overrides of [{ kind: 'like' }, { kind: 'at', ps: 0 }, { kind: 'at', ps: 21 }, { kind: 'at', pn: 0 }]) {
    await assert.rejects(
      () => readMsgfeed({ kind: 'at', cookie: '', fetchImpl, ...overrides }),
      (error) => error.code === 'BAD_ARGUMENTS'
    )
  }
  assert.equal(calls, 0)
})

test('readMsgfeed throws MSGFEED_FAILED with details on a bad response', async () => {
  const fetchImpl = async () => jsonResponse({ code: -400, message: 'bad request' })
  await assert.rejects(
    () => readMsgfeed({ kind: 'reply', cookie: '', fetchImpl }),
    (error) => error.code === 'MSGFEED_FAILED' && error.details?.code === -400 && typeof error.requestId === 'string'
  )
})

test('readMsgfeed preserves RISK_CONTROL on a risk-controlled response', async () => {
  const fetchImpl = async () => jsonResponse({ code: -412, message: 'risk' })
  await assert.rejects(
    () => readMsgfeed({ kind: 'at', cookie: '', fetchImpl }),
    (error) => error.code === 'RISK_CONTROL' && error.retryable === true
  )
})
