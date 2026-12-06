import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { BiliError } from '@fishtank/shared'
import { readCredentials, writeCredentials, cookieHeader } from '../src/credentials.js'

function tempFile(t, name = 'credentials.json') {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fishtank-cred-'))
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  return path.join(dir, name)
}

test('round-trips credentials and builds a cookie header', (t) => {
  const file = tempFile(t)
  writeCredentials({
    sessdata: 'sess_1',
    bili_jct: 'jct_1',
    buvid3: 'buvid_1',
    dede_user_id: '10001'
  }, file)
  const cred = readCredentials(file)
  assert.equal(cred.sessdata, 'sess_1')
  assert.equal(cred.bili_jct, 'jct_1')
  assert.equal(cred.buvid3, 'buvid_1')
  assert.equal(cred.dede_user_id, '10001')
  assert.equal(cookieHeader(cred), 'SESSDATA=sess_1; bili_jct=jct_1; buvid3=buvid_1; DedeUserID=10001')
})

test('missing credentials file throws NO_CREDENTIALS', (t) => {
  const file = tempFile(t, 'missing.json')
  assert.throws(
    () => readCredentials(file),
    (error) =>
      error instanceof BiliError &&
      error.code === 'NO_CREDENTIALS' &&
      error.message === '凭据文件不存在'
  )
})

test('malformed JSON throws NO_CREDENTIALS without leaking content', (t) => {
  const file = tempFile(t)
  fs.writeFileSync(file, '{"sessdata":"SECRET-VALUE","bili_jct":')
  assert.throws(
    () => readCredentials(file),
    (error) =>
      error instanceof BiliError &&
      error.code === 'NO_CREDENTIALS' &&
      error.message === '凭据文件无法解析' &&
      !error.message.includes('sessdata') &&
      !error.message.includes('SECRET')
  )
})

test('missing sessdata or bili_jct throws NO_CREDENTIALS', (t) => {
  const cases = [
    { bili_jct: 'jct_1' },
    { sessdata: 'sess_1' },
    {}
  ]
  for (const raw of cases) {
    const file = tempFile(t)
    fs.writeFileSync(file, JSON.stringify(raw))
    assert.throws(
      () => readCredentials(file),
      (error) =>
        error instanceof BiliError &&
        error.code === 'NO_CREDENTIALS' &&
        error.message === '凭据缺少 sessdata 或 bili_jct'
    )
  }
})

test('reads a credentials file with a UTF-8 BOM', (t) => {
  const file = tempFile(t)
  fs.writeFileSync(file, `﻿${JSON.stringify({ sessdata: 'sess_1', bili_jct: 'jct_1' })}`)
  const cred = readCredentials(file)
  assert.equal(cred.sessdata, 'sess_1')
  assert.equal(cred.bili_jct, 'jct_1')
})

test('writeCredentials rejects invalid credentials with BAD_CREDENTIALS', (t) => {
  const file = tempFile(t)
  const invalid = [
    null,
    undefined,
    {},
    { sessdata: 'sess_1' },
    { bili_jct: 'jct_1' },
    { sessdata: '   ', bili_jct: 'jct_1' }
  ]
  for (const cred of invalid) {
    assert.throws(
      () => writeCredentials(cred, file),
      (error) => error instanceof BiliError && error.code === 'BAD_CREDENTIALS'
    )
  }
  assert.equal(fs.existsSync(file), false)
})

test('cookieHeader rejects missing credentials with BAD_CREDENTIALS', () => {
  const invalid = [null, undefined, {}, { sessdata: 'sess_1' }, { bili_jct: 'jct_1' }]
  for (const cred of invalid) {
    assert.throws(
      () => cookieHeader(cred),
      (error) => error instanceof BiliError && error.code === 'BAD_CREDENTIALS'
    )
  }
})

test('cookieHeader omits optional buvid3 and dede_user_id when absent', () => {
  assert.equal(
    cookieHeader({ sessdata: 'sess_1', bili_jct: 'jct_1' }),
    'SESSDATA=sess_1; bili_jct=jct_1'
  )
})
