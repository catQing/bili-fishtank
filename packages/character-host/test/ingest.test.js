import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createInbox } from '../src/store/inbox.js'
import { pollInbox } from '../src/engine/ingest.js'

function tempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'fishtank-ingest-'))
}

function commentEvent(eventId, uid) {
  return {
    eventId,
    dedupeKey: `bilibili:comment:1:${eventId}`,
    type: 'comment.received',
    actor: { uid },
    payload: { text: 'hi' }
  }
}

function dmEvent(eventId, uid) {
  return {
    eventId,
    dedupeKey: `bilibili:dm:${eventId}`,
    type: 'dm.received',
    actor: { uid },
    payload: { text: 'hi' }
  }
}

test('pollInbox reads watched comments and DM sessions, filtering own events', async () => {
  const inbox = createInbox(tempDir())
  const result = await pollInbox({
    cookie: 'SESSDATA=x',
    selfUid: '9',
    config: { watchBvids: ['BV1xx'], dmEnabled: true, dmSessions: 2 },
    inbox,
    readComments: async ({ bvid, ps }) => {
      assert.equal(bvid, 'BV1xx')
      assert.equal(ps, 20)
      return { data: { events: [commentEvent('c1', '1'), commentEvent('c2', '9')] } }
    },
    listSessions: async () => ({
      data: { sessions: [{ talker_id: 2, session_type: 1 }, { talker_id: 3, session_type: 2 }] }
    }),
    readMessages: async ({ talkerId }) => ({
      data: { events: [dmEvent(`d${talkerId}a`, '2'), dmEvent(`d${talkerId}b`, '9')] }
    })
  })

  assert.equal(result.added, 3)
  assert.equal(result.skipped, 0)
  assert.equal(await inbox.count(), 3)
})

test('pollInbox keeps going after a reader failure and reports it', async () => {
  const inbox = createInbox(tempDir())
  const result = await pollInbox({
    cookie: 'x',
    selfUid: '9',
    config: { watchBvids: ['BVbad', 'BVok'], dmEnabled: false },
    inbox,
    readComments: async ({ bvid }) => {
      if (bvid === 'BVbad') throw Object.assign(new Error('risk'), { code: 'RISK_CONTROL' })
      return { data: { events: [commentEvent('ok1', '1')] } }
    },
    listSessions: async () => ({ data: { sessions: [] } }),
    readMessages: async () => ({ data: { events: [] } })
  })

  assert.equal(result.added, 1)
  assert.equal(result.errors.length, 1)
  assert.equal(result.errors[0].code, 'RISK_CONTROL')
})

test('pollInbox reports CLI envelopes with ok:false instead of silently skipping', async () => {
  const inbox = createInbox(tempDir())
  const result = await pollInbox({
    config: { watchBvids: ['BVx'], dmEnabled: true, dmSessions: 1 },
    inbox,
    readComments: async () => ({ ok: false, code: 'RISK_CONTROL', message: 'risk' }),
    listSessions: async () => ({ ok: false, code: 'SESSIONS_FAILED', message: 'no' }),
    readMessages: async () => ({ data: { events: [] } })
  })
  assert.equal(result.added, 0)
  assert.deepEqual(result.errors.map((error) => error.scope), ['comments', 'sessions'])
})

test('pollInbox skips sessions without a usable talker id', async () => {
  const inbox = createInbox(tempDir())
  const calls = []
  const result = await pollInbox({
    cookie: 'x',
    config: { watchBvids: [], dmEnabled: true, dmSessions: 5 },
    inbox,
    readComments: async () => ({ data: { events: [] } }),
    listSessions: async () => ({
      data: { sessions: [{ talker_id: 0 }, { talker_id: 'bad' }, { talker_id: 5 }] }
    }),
    readMessages: async ({ talkerId }) => {
      calls.push(talkerId)
      return { data: { events: [dmEvent('d5', '5')] } }
    }
  })

  assert.deepEqual(calls, ['5'])
  assert.equal(result.added, 1)
})

function mentionEvent(eventId, uid) {
  return {
    eventId,
    dedupeKey: `bilibili:comment:1:${eventId}`,
    type: 'comment.received',
    actor: { uid },
    payload: { text: '@\u6211', direct: true }
  }
}

test('pollInbox polls @ and reply msgfeed and appends mention events', async () => {
  const inbox = createInbox(tempDir())
  const kinds = []
  const result = await pollInbox({
    cookie: 'x',
    selfUid: '9',
    config: { watchBvids: [], dmEnabled: false },
    inbox,
    listSessions: async () => ({ data: { sessions: [] } }),
    readMessages: async () => ({ data: { events: [] } }),
    readMsgfeed: async ({ kind, ps, pn }) => {
      kinds.push(`${kind}:${ps}:${pn}`)
      return { data: { events: [mentionEvent(`${kind}1`, '1'), mentionEvent(`${kind}2`, '9')] } }
    }
  })
  assert.deepEqual(kinds, ['at:20:1', 'reply:20:1'])
  assert.equal(result.added, 2)
  assert.equal(result.skipped, 0)
  assert.equal(result.errors.length, 0)
})

test('pollInbox keeps going when msgfeed fails and reports the scope', async () => {
  const inbox = createInbox(tempDir())
  const result = await pollInbox({
    cookie: 'x',
    selfUid: '9',
    config: { watchBvids: [], dmEnabled: false },
    inbox,
    listSessions: async () => ({ data: { sessions: [] } }),
    readMessages: async () => ({ data: { events: [] } }),
    readMsgfeed: async ({ kind }) => {
      if (kind === 'at') throw Object.assign(new Error('risk'), { code: 'RISK_CONTROL' })
      return { data: { events: [mentionEvent('r1', '1')] } }
    }
  })
  assert.equal(result.added, 1)
  assert.equal(result.errors.length, 1)
  assert.equal(result.errors[0].scope, 'msgfeed')
  assert.equal(result.errors[0].kind, 'at')
})
