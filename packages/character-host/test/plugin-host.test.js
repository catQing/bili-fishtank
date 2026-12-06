import test from 'node:test'
import assert from 'node:assert/strict'
import { apply } from '../lib/index.js'

test('plugin reports a missing session controller instead of throwing', () => {
  const provided = {}
  apply({ provide: (key, value) => { provided[key] = value } })
  assert.equal(provided.characterHost.enabled, false)
  assert.equal(provided.characterHost.reason, 'session-controller-missing')
})

test('plugin wires schedulers and cleans them up', () => {
  const provided = {}
  const disposers = []
  apply({
    sessionController: { prompt: async () => '{"action":"skip","reason":"test"}' },
    logger: { info() {} },
    provide: (key, value) => { provided[key] = value },
    effect: (factory) => disposers.push(factory())
  }, {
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
  for (const dispose of disposers) dispose()
})
