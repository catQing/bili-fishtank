import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { readCredentials, writeCredentials, cookieHeader } from '../src/credentials.js'

test('round-trips credentials and builds a cookie header', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fishtank-cred-'))
  const file = path.join(dir, 'credentials.json')
  writeCredentials({
    sessdata: 'sess_1',
    bili_jct: 'jct_1',
    buvid3: 'buvid_1',
    dede_user_id: '10001'
  }, file)
  const cred = readCredentials(file)
  assert.equal(cred.sessdata, 'sess_1')
  assert.equal(cred.bili_jct, 'jct_1')
  assert.equal(cookieHeader(cred), 'SESSDATA=sess_1; bili_jct=jct_1; buvid3=buvid_1; DedeUserID=10001')
})

test('missing credentials file throws NO_CREDENTIALS', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fishtank-cred-'))
  assert.throws(
    () => readCredentials(path.join(dir, 'missing.json')),
    (error) => error.code === 'NO_CREDENTIALS'
  )
})
