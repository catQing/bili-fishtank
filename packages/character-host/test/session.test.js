import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createDshSession } from '../src/dsh/session.js'
import { createDispatcher } from '../src/engine/dispatcher.js'

function createOutbox() {
  const rows = []
  return {
    rows,
    async list() { return rows },
    async add(effect) {
      const id = `eff_${rows.length + 1}`
      rows.push({ id, ...effect, status: 'pending' })
      return id
    },
    async mark(id, status, extra = {}) {
      const row = rows.find((item) => item.id === id)
      Object.assign(row, { status, ...extra })
      return row
    }
  }
}

test('DSH adapter prompts the single character session', async () => {
  let seen
  let seenSignal
  const signal = new AbortController().signal
  const controller = {
    prompt: async (input, passedSignal) => {
      seen = input
      seenSignal = passedSignal
      return { ok: true }
    }
  }
  const session = createDshSession({ controller, sessionId: 'her' })
  await session.prompt('hello', signal)
  assert.equal(seen.sessionId, 'her')
  assert.equal(seen.mode, 'queue')
  assert.deepEqual(seen.content, [{ type: 'text', text: 'hello' }])
  assert.equal(seenSignal, signal)
})

test('DSH adapter waits for the assistant event text when provided', async () => {
  const controller = { async prompt() { return { ok: true, accepted: true } } }
  const session = createDshSession({
    controller,
    sessionId: 'her',
    waitForAssistant: async () => '{"action":"reply","text":"晚安","reason":"x"}'
  })
  const text = await session.prompt('hello')
  assert.match(text, /"action":"reply"/)
})

test('DSH adapter supports the SessionFace prompt(content, mode, signal) shape', async () => {
  let seen
  const controller = {
    async prompt(content, mode, signal) {
      seen = { content, mode, signal }
      return { ok: true }
    }
  }
  const session = createDshSession({ controller, sessionId: 'her' })
  const signal = AbortSignal.timeout(1000)
  await session.prompt('hello', signal)
  assert.deepEqual(seen.content, [{ type: 'text', text: 'hello' }])
  assert.equal(seen.mode, 'queue')
  assert.equal(seen.signal, signal)
})

test('DSH adapter retries with an options.signal shape', async () => {
  const calls = []
  const controller = {
    async prompt(input, signal) {
      calls.push({ input, signal })
      if (calls.length === 1) throw new TypeError("Cannot read properties of undefined (reading 'throwIfAborted')")
      return { ok: true }
    }
  }
  const session = createDshSession({ controller, sessionId: 'her' })
  const result = await session.prompt('hello', AbortSignal.timeout(1000))
  assert.equal(result.ok, true)
  assert.equal(calls.length, 2)
  assert.equal(typeof calls[0].signal.throwIfAborted, 'function')
  assert.equal(typeof calls[1].signal.signal.throwIfAborted, 'function')
})

test('DSH adapter creates a workspace-backed session when needed', async () => {
  const requests = []
  let attempts = 0
  const controller = {
    async prompt() {
      attempts += 1
      if (attempts === 1) throw Object.assign(new Error('missing'), { code: 'session/not-found' })
      return { ok: true }
    },
    async create(request) {
      requests.push(request)
      return { sessionId: 'new-id' }
    }
  }
  const workspaces = []
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'fishtank-session-'))
  const session = createDshSession({
    controller,
    sessionId: 'bili-whale',
    cwd,
    workspaceController: {
      async create(input) {
        workspaces.push(input)
        return { workspace: { workspaceId: 'w1' } }
      }
    }
  })
  await session.prompt('hello')
  assert.deepEqual(workspaces, [{ path: cwd }])
  assert.deepEqual(requests, [{ sessionId: 'bili-whale', workspaceId: 'w1' }])
})

test('DSH adapter names the workspace after creating it', async () => {
  const requests = []
  const renames = []
  let attempts = 0
  const controller = {
    async prompt() {
      attempts += 1
      if (attempts === 1) throw Object.assign(new Error('missing'), { code: 'session/not-found' })
      return { ok: true }
    },
    async create(request) {
      requests.push(request)
      return { sessionId: 'yuexi-u-1' }
    }
  }
  const session = createDshSession({
    controller,
    sessionId: 'yuexi-u-1',
    cwd: '/tmp/YueXi-comments',
    workspaceTitle: "YueXi's comment section",
    workspaceController: {
      async create(input) { return { workspace: { workspaceId: 'w-comments' } } },
      async rename(input) { renames.push(input); return { workspace: { workspaceId: 'w-comments' } } }
    }
  })
  await session.prompt('hello')
  assert.deepEqual(renames, [{ workspaceId: 'w-comments', title: "YueXi's comment section" }])
  assert.deepEqual(requests, [{ sessionId: 'yuexi-u-1', workspaceId: 'w-comments' }])
})

test('DSH adapter passes the agent preset when creating a session', async () => {
  const requests = []
  let attempts = 0
  const controller = {
    async prompt() {
      attempts += 1
      if (attempts === 1) throw Object.assign(new Error('missing'), { code: 'session/not-found' })
      return { ok: true }
    },
    async create(request) {
      requests.push(request)
      return { sessionId: 'yuexi-v4' }
    }
  }
  const session = createDshSession({
    controller,
    sessionId: 'yuexi-v4',
    cwd: '/tmp/whale',
    agentPreset: 'yuexi'
  })
  await session.prompt('hello')
  assert.deepEqual(requests, [{ sessionId: 'yuexi-v4', cwd: '/tmp/whale', agentPreset: 'yuexi' }])
})

test('DSH adapter creates a missing session once and retries with the returned id', async () => {
  let attempts = 0
  let creates = 0
  const seenIds = []
  const controller = {
    async prompt(input) {
      seenIds.push(input.sessionId)
      attempts += 1
      if (attempts === 1) throw Object.assign(new Error('missing'), { code: 'session/not-found' })
      return { ok: true }
    },
    async create() {
      creates += 1
      return { sessionId: 'created-id' }
    }
  }
  let bound = ''
  const session = createDshSession({ controller, sessionId: 'her', onSessionId: (id) => { bound = id } })
  await session.prompt('hello')
  await session.prompt('again')
  assert.equal(creates, 1)
  assert.equal(attempts, 3)
  assert.deepEqual(seenIds, ['her', 'created-id', 'created-id'])
  assert.equal(bound, 'created-id')
  assert.equal(session.sessionId, 'created-id')
})

test('dispatcher stops after a failed dry-run', async () => {
  const calls = []
  const outbox = createOutbox()
  const dispatcher = createDispatcher({
    runBili: async (args) => {
      calls.push(args)
      return { ok: false, code: 'DRY_FAILED', message: 'dry', requestId: 'r1' }
    },
    outbox
  })

  const result = await dispatcher.sendComment({ oid: '1', message: 'hi' })
  assert.equal(result.ok, false)
  assert.equal(calls.length, 1)
  assert.equal(calls[0].at(-1), '--dry')
  assert.equal(outbox.rows.length, 0)
})

test('dispatcher sends a comment with thread fields and records the receipt', async () => {
  const calls = []
  const outbox = createOutbox()
  const dispatcher = createDispatcher({
    runBili: async (args) => {
      calls.push(args)
      return args.includes('--dry')
        ? { ok: true, code: 0, data: {}, requestId: 'dry' }
        : { ok: true, code: 0, data: { rpid: '322299281793' }, requestId: 'send' }
    },
    outbox
  })

  const result = await dispatcher.sendComment({
    oid: '117710809734696',
    bvid: 'BV1Mr1ezGEva',
    message: '晚安',
    root: '322299281793',
    parent: '322299281794',
    type: 1
  })

  assert.equal(result.data.rpid, '322299281793')
  assert.equal(calls.length, 2)
  assert.equal(calls[1].at(-1), '--go')
  for (const flag of ['--oid', '--bvid', '--message', '--root', '--parent', '--type']) {
    assert.ok(calls[0].includes(flag), flag)
  }
  assert.equal(outbox.rows.length, 1)
  assert.equal(outbox.rows[0].type, 'SendComment')
  assert.equal(outbox.rows[0].status, 'sent')
  assert.equal(outbox.rows[0].receipt, '322299281793')
})

test('dispatcher omits zero root and parent for top-level comments', async () => {
  const calls = []
  const dispatcher = createDispatcher({
    runBili: async (args) => {
      calls.push(args)
      return { ok: true, code: 0, data: {}, requestId: 'r' }
    },
    outbox: createOutbox()
  })
  await dispatcher.sendComment({ oid: '1', message: 'hi', root: '0', parent: '0' })
  assert.equal(calls[0].includes('--root'), false)
  assert.equal(calls[0].includes('--parent'), false)
})

test('dispatcher marks a failed send without touching requestId', async () => {
  const outbox = createOutbox()
  const dispatcher = createDispatcher({
    runBili: async (args) => args.includes('--dry')
      ? { ok: true, code: 0, data: {}, requestId: 'dry' }
      : { ok: false, code: 'COMMENT_FAILED', message: 'nope', requestId: 'req_send' },
    outbox
  })

  const result = await dispatcher.sendComment({ oid: '1', message: 'hi' })
  assert.equal(result.code, 'COMMENT_FAILED')
  assert.equal(outbox.rows[0].status, 'failed')
  assert.equal(outbox.rows[0].code, 'COMMENT_FAILED')
  assert.equal(outbox.rows[0].id, 'eff_1')
})

test('dispatcher sends a DM through dm-send and records the receipt', async () => {
  const outbox = createOutbox()
  const calls = []
  const dispatcher = createDispatcher({
    runBili: async (args) => {
      calls.push(args)
      return args.includes('--dry')
        ? { ok: true, code: 0, data: {}, requestId: 'dry' }
        : { ok: true, code: 0, data: { msgKey: 'm1' }, requestId: 'send' }
    },
    outbox
  })
  const result = await dispatcher.sendDm({ toUid: '10001', message: '晚安' })
  assert.equal(result.data.msgKey, 'm1')
  assert.equal(calls[0][0], 'dm-send')
  assert.ok(calls[0].includes('--to'))
  assert.equal(outbox.rows[0].type, 'SendDm')
  assert.equal(outbox.rows[0].status, 'sent')
  assert.equal(outbox.rows[0].receipt, 'm1')
})

test('dispatcher posts a dynamic and records its id', async () => {
  const outbox = createOutbox()
  const dispatcher = createDispatcher({
    runBili: async (args) => args.includes('--dry')
      ? { ok: true, code: 0, data: {}, requestId: 'dry' }
      : { ok: true, code: 0, data: { dynamic_id_str: '9007199254740993' }, requestId: 'send' },
    outbox
  })

  const result = await dispatcher.postDynamic({ text: '鱼缸今天有点冷' })
  assert.equal(result.data.dynamic_id_str, '9007199254740993')
  assert.equal(outbox.rows[0].type, 'PostDynamic')
  assert.equal(outbox.rows[0].status, 'sent')
  assert.equal(outbox.rows[0].receipt, '9007199254740993')
})

test('DSH adapter retries once when the turn ends with an error', async () => {
  let calls = 0
  const controller = { async prompt() { calls += 1; return { ok: true } } }
  let waits = 0
  const session = createDshSession({
    controller,
    sessionId: 'her',
    waitForAssistant: async () => {
      waits += 1
      return waits === 1 ? { error: 'Incomplete JSON segment at the end', code: 'PI_AI_ERROR' } : '好'
    }
  })
  const text = await session.prompt('hello')
  assert.equal(text, '好')
  assert.equal(calls, 2)
})

test('DSH adapter surfaces turn errors after the retry', async () => {
  const controller = { async prompt() { return { ok: true } } }
  const session = createDshSession({
    controller,
    sessionId: 'her',
    waitForAssistant: async () => ({ error: 'Incomplete JSON segment at the end', code: 'PI_AI_ERROR' })
  })
  await assert.rejects(() => session.prompt('hello'), /turn error/)
})
