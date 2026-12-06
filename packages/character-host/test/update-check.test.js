import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createUpdateChecker, isNewerVersion } from '../src/engine/update-check.js'

test('isNewerVersion compares numeric versions', () => {
  assert.equal(isNewerVersion('0.5.0', '0.4.9'), true)
  assert.equal(isNewerVersion('0.4.0', '0.4.0'), false)
  assert.equal(isNewerVersion('0.3.9', '0.4.0'), false)
  assert.equal(isNewerVersion('v1.0.0', '0.9.9'), true)
})

test('update checker clones the private repo and reads its manifest', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'fishtank-update-test-'))
  const checker = createUpdateChecker({
    currentVersion: '0.4.0',
    tempRoot: root,
    runCommand: async (command, args) => {
      if (args[0] === 'clone') {
        const target = args[args.length - 1]
        fs.writeFileSync(path.join(target, 'package.json'), JSON.stringify({ version: '0.5.0' }))
        return ''
      }
      if (args.includes('rev-parse')) return 'abc123'
      throw new Error(`unexpected ${command} ${args.join(' ')}`)
    }
  })
  const result = await checker.check()
  assert.equal(result.currentVersion, '0.4.0')
  assert.equal(result.latestVersion, '0.5.0')
  assert.equal(result.latestCommit, 'abc123')
  assert.equal(result.updateAvailable, true)
})

test('update checker returns an error instead of throwing', async () => {
  const checker = createUpdateChecker({
    currentVersion: '0.4.0',
    tempRoot: fs.mkdtempSync(path.join(os.tmpdir(), 'fishtank-update-test-')),
    runCommand: async () => { throw new Error('no credentials') }
  })
  const result = await checker.check()
  assert.match(result.error, /no credentials/)
  assert.equal(result.updateAvailable, undefined)
})
