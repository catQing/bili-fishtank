import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { apply } from '../lib/index.js'

test('plugin reports a missing session controller instead of throwing', () => {
  const provided = {}
  apply({ provide: (key, value) => { provided[key] = value } })
  assert.equal(provided.characterHost.enabled, false)
  assert.equal(provided.characterHost.reason, 'session-controller-missing')
})

test('plugin wires schedulers, settings API, and cleanup', () => {
  const provided = {}
  const disposers = []
  const routes = []
  apply({
    sessionController: { prompt: async () => '{"action":"skip","reason":"test"}' },
    webServer: {
      register(route) {
        routes.push(route)
        return () => {}
      }
    },
    logger: { info() {} },
    provide: (key, value) => { provided[key] = value },
    effect: (factory) => disposers.push(factory())
  }, {
    personaFile: path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'fishtank-plugin-')), 'persona.md'),
    memeDbFile: path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'fishtank-memedb-')), 'yueximeme.db'),
    config: {
      sessionId: 'her',
      ownerUid: '9',
      watchBvids: [],
      dmEnabled: false,
      ingestMs: 3600000,
      tickMs: 3600000,
      dailyMax: 1,
      proactive: true,
      identity: 'test'
    }
  })

  assert.equal(typeof provided.characterHost.session.prompt, 'function')
  assert.equal(typeof provided.characterHost.ingestScheduler.stop, 'function')
  assert.equal(typeof provided.characterHost.proactiveScheduler.stop, 'function')
  assert.deepEqual(routes.map((route) => route.path), [
    '/bili-fishtank/icon',
    '/bili-fishtank/status',
    '/bili-fishtank/memes',
    '/bili-fishtank/memes/detail',
    '/bili-fishtank/preview',
    '/bili-fishtank/update-check',
    '/bili-fishtank/update',
    '/bili-fishtank/auth/status',
    '/bili-fishtank/auth/qr/start',
    '/bili-fishtank/auth/qr/status',
    '/bili-fishtank/config',
    '/bili-fishtank/pause',
    '/bili-fishtank/resume',
    '/bili-fishtank/life/wake'
  ])
  for (const dispose of disposers) dispose()
})
