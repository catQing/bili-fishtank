import { createDshSession } from '../src/dsh/session.js'
import { createScheduler } from '../src/engine/scheduler.js'
import { buildProactivePrompt, canPostDynamic } from '../src/engine/proactive.js'
import { planWake } from '../src/engine/night-plan.js'
import { initialLifeState } from '../src/store/state.js'
import { readJson, writeJsonAtomic } from '../src/store/json-store.js'
import { paths } from '../src/paths.js'

const PROMPT_GAP_MS = 3 * 3600000

export const inject = ['sessionController']

export function apply(ctx) {
  if (typeof ctx?.sessionController?.prompt !== 'function') {
    ctx?.provide?.('characterHost', { enabled: false, reason: 'session-controller-missing' })
    return
  }

  const session = createDshSession({ controller: ctx.sessionController, sessionId: 'her' })
  const defaults = {
    ...initialLifeState(),
    postsToday: 0,
    lastPostAt: 0,
    lastProactivePromptAt: 0,
    paused: false
  }
  const stored = readJson(paths.life, {})
  const life = {
    ...defaults,
    ...stored,
    mood: { ...defaults.mood, ...(stored.mood ?? {}) },
    baseline: { ...defaults.baseline, ...(stored.baseline ?? {}) }
  }

  const scheduler = createScheduler({
    tickMs: 600000,
    onTick: async (now) => {
      if (life.paused) return
      if (now - (life.lastProactivePromptAt ?? 0) < PROMPT_GAP_MS) return
      if (!canPostDynamic({ now, lastPostAt: life.lastPostAt, postsToday: life.postsToday })) return
      const plan = planWake({ now, mood: life.mood })
      if (plan.action !== 'wake') return
      await session.prompt(buildProactivePrompt({
        kind: 'daily',
        moment: '夜里醒了一下',
        state: JSON.stringify(life.mood)
      }))
      life.lastProactivePromptAt = now
      writeJsonAtomic(paths.life, life)
    }
  })

  scheduler.start()
  ctx.effect?.(() => () => scheduler.stop())
  ctx.provide?.('characterHost', { session, scheduler })
}

export default { name: 'character-host', inject, apply }
