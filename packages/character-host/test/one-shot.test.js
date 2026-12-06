import test from 'node:test'
import assert from 'node:assert/strict'
import { createOneShot } from '../src/dsh/one-shot.js'

test('one-shot streams text without creating a session', async () => {
  let seen
  const llm = {
    async *stream(request) {
      seen = request
      yield { type: 'block-start', index: 0, blockType: 'text' }
      yield { type: 'text-delta', index: 0, text: '{"action":' }
      yield { type: 'text-delta', index: 0, text: '"reply"}' }
      yield { type: 'finish', reason: { kind: 'stop' } }
    }
  }
  const oneShot = createOneShot({ llm, provider: 'google', model: 'gemini-3.5-flash-lite' })
  const text = await oneShot({ system: 'task system', prompt: 'do the task' })
  assert.equal(text, '{"action":"reply"}')
  assert.equal(seen.provider, 'google')
  assert.equal(seen.model, 'gemini-3.5-flash-lite')
  assert.equal(seen.system, 'task system')
  assert.deepEqual(seen.messages, [{ role: 'user', content: [{ type: 'text', text: 'do the task' }] }])
})

test('one-shot falls back to assembled text blocks when no deltas arrive', async () => {
  const llm = {
    async *stream() {
      yield { type: 'block-end', index: 0, block: { type: 'text', text: 'block text' } }
      yield { type: 'finish', reason: { kind: 'stop' } }
    }
  }
  const oneShot = createOneShot({ llm, provider: 'google', model: 'gemini-3.5-flash-lite' })
  assert.equal(await oneShot({ prompt: 'x' }), 'block text')
})

test('one-shot unwraps a fenced JSON block', async () => {
  const llm = {
    async *stream() {
      yield { type: 'text-delta', index: 0, text: '```json\n{"interests":["海"]}\n```' }
      yield { type: 'finish', reason: { kind: 'stop' } }
    }
  }
  const oneShot = createOneShot({ llm, provider: 'google', model: 'gemini-3.5-flash-lite' })
  assert.equal(await oneShot({ prompt: 'x' }), '{"interests":["海"]}')
})

test('one-shot surfaces a failed finish', async () => {
  const llm = {
    async *stream() {
      yield { type: 'finish', reason: { kind: 'error', failure: { message: 'quota' } } }
    }
  }
  const oneShot = createOneShot({ llm, provider: 'google', model: 'gemini-3.5-flash-lite' })
  await assert.rejects(() => oneShot({ prompt: 'x' }), /quota/)
})

test('one-shot fails clearly without an LLM service or model', async () => {
  await assert.rejects(() => createOneShot({})({ prompt: 'x' }), /LLM service unavailable/)
  await assert.rejects(
    () => createOneShot({ llm: { stream() {} }, provider: 'google' })({ prompt: 'x' }),
    /model is not configured/
  )
})
