import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createInbox } from '../src/store/inbox.js'
import { createOutbox } from '../src/store/outbox.js'

function tempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'fishtank-'))
}

test('inbox appends once per eventId and exposes pending events', async () => {
  const dir = tempDir()
  const inbox = createInbox(dir)
  await inbox.append({ eventId: 'e1', type: 'comment.received' })
  await inbox.append({ eventId: 'e1', type: 'comment.received' })
  assert.equal(await inbox.count(), 1)
  assert.equal((await inbox.pending())[0].eventId, 'e1')
})

test('inbox dedupes resampled events by dedupeKey', async () => {
  const dir = tempDir()
  const inbox = createInbox(dir)
  await inbox.append({ eventId: 'run1', dedupeKey: 'bilibili:comment:1:2', type: 'comment.received' })
  await inbox.append({ eventId: 'run2', dedupeKey: 'bilibili:comment:1:2', type: 'comment.received' })
  assert.equal(await inbox.count(), 1)
  assert.equal((await inbox.pending()).length, 1)
})

test('outbox stores effects until acknowledged', async () => {
  const dir = tempDir()
  const outbox = createOutbox(dir)
  const id = await outbox.add({ type: 'SendComment', payload: { text: 'hi' } })
  assert.equal((await outbox.list())[0].id, id)
  await outbox.mark(id, 'sent', { receipt: 'rpid_1' })
  assert.equal((await outbox.list())[0].status, 'sent')
})

test('inbox pending picks up appended lines incrementally', async () => {
  const dir = tempDir()
  const inbox = createInbox(dir)
  await inbox.append({ eventId: 'e1', type: 'comment.received' })
  assert.deepEqual((await inbox.pending()).map((row) => row.eventId), ['e1'])
  await inbox.append({ eventId: 'e2', type: 'comment.received' })
  assert.deepEqual((await inbox.pending()).map((row) => row.eventId), ['e1', 'e2'])
  // 外部（另一个进程）追加的新行也要能读到
  fs.appendFileSync(path.join(dir, 'inbox.jsonl'), JSON.stringify({ eventId: 'e3' }) + '\n')
  assert.deepEqual((await inbox.pending()).map((row) => row.eventId), ['e1', 'e2', 'e3'])
})
