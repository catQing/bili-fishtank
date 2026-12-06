import path from 'node:path'
import { createDshSession } from '../src/dsh/session.js'
import { createScheduler } from '../src/engine/scheduler.js'
import { buildProactivePrompt, canPostDynamic, parseProactiveDecision } from '../src/engine/proactive.js'
import { planWake } from '../src/engine/night-plan.js'
import { pollInbox } from '../src/engine/ingest.js'
import { processInbox, extractText } from '../src/engine/pipeline.js'
import { createDispatcher } from '../src/engine/dispatcher.js'
import { createRunBili } from '../src/engine/run-bili.js'
import { initialLifeState } from '../src/store/state.js'
import { createInbox } from '../src/store/inbox.js'
import { createOutbox } from '../src/store/outbox.js'
import { readJson, writeJsonAtomic } from '../src/store/json-store.js'
import { readUsers, writeUser } from '../src/store/users.js'
import { readConfig } from '../src/config.js'
import { paths } from '../src/paths.js'
function cliReaders(runBili) {
  return {
    readComments: ({ bvid, sort = 'time', ps = 50, pn = 1 }) => runBili([
      'comments', bvid, '--sort', sort, '--ps', String(ps), '--pn', String(pn)
    ]),
    listSessions: ({ size = 20 }) => runBili(['dm', '--sessions', '--size', String(size)]),
    readMessages: ({ talkerId, sessionType = 1, size = 20 }) => runBili([
      'dm', '--messages', '--talker', String(talkerId), '--session-type', String(sessionType), '--size', String(size)
    ])
  }
}

const PROMPT_GAP_MS = 3 * 3600000
const SHANGHAI_DAY = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Shanghai',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit'
})

function todayInShanghai(now) {
  return SHANGHAI_DAY.format(new Date(now))
}

export const inject = ['sessionController']

export function apply(ctx, options = {}) {
  const logger = typeof ctx?.logger?.info === 'function'
    ? (message) => ctx.logger.info(message)
    : () => {}

  if (typeof ctx?.sessionController?.prompt !== 'function') {
    ctx?.provide?.('characterHost', { enabled: false, reason: 'session-controller-missing' })
    return
  }

  const config = options.config ?? readConfig()
  const session = createDshSession({ controller: ctx.sessionController, sessionId: config.sessionId })
  const defaults = {
    ...initialLifeState(),
    postsToday: 0,
    postsDay: todayInShanghai(Date.now()),
    lastPostAt: 0,
    lastProactivePromptAt: 0,
    handledEvents: [],
    paused: false
  }
  const stored = readJson(paths.life, {})
  let life = {
    ...defaults,
    ...stored,
    mood: { ...defaults.mood, ...(stored.mood ?? {}) },
    baseline: { ...defaults.baseline, ...(stored.baseline ?? {}) }
  }
  let users = readUsers(paths.users)

  const inbox = createInbox(path.dirname(paths.inbox))
  const outbox = createOutbox(path.dirname(paths.outbox))
  const persist = (state) => {
    writeJsonAtomic(paths.life, state.life)
    for (const profile of Object.values(state.users ?? {})) writeUser(paths.users, profile)
  }

  const cliPath = options.cliPath ?? process.env.BILI_FISHTANK_CLI
  const runBili = cliPath ? createRunBili(cliPath) : null
  const readers = runBili ? cliReaders(runBili) : null
  const dispatcher = runBili ? createDispatcher({ runBili, outbox }) : null
  let ownerUid = String(config.ownerUid || '')
  let warnedOwner = false

  async function resolveOwnerUid() {
    if (ownerUid || !runBili) return ownerUid
    const status = await runBili(['auth', 'status'])
    if (status?.ok && status.data?.mid !== undefined) ownerUid = String(status.data.mid)
    return ownerUid
  }

  const ingestScheduler = createScheduler({
    tickMs: config.ingestMs,
    onTick: async () => {
      if (!readers) return
      const uid = await resolveOwnerUid()
      if (!uid) {
        if (!warnedOwner) logger('[character-host] 无法确定 ownerUid，事件轮询暂停')
        warnedOwner = true
        return
      }
      const polled = await pollInbox({
        config,
        inbox,
        ownerUid: uid,
        readComments: readers.readComments,
        listSessions: readers.listSessions,
        readMessages: readers.readMessages,
        logger
      })
      if (polled.errors.length > 0) logger(`[character-host] 轮询错误 ${polled.errors.length} 个`)
      const result = await processInbox({
        inbox,
        life,
        users,
        session,
        dispatcher,
        config,
        persist,
        logger
      })
      life = result.life
      users = result.users
    }
  })

  const proactiveScheduler = createScheduler({
    tickMs: config.tickMs,
    onTick: async (now) => {
      if (life.paused || config.proactive === false) return
      const day = todayInShanghai(now)
      if (life.postsDay !== day) {
        life.postsDay = day
        life.postsToday = 0
      }
      if (now - (life.lastProactivePromptAt ?? 0) < PROMPT_GAP_MS) return
      if (!canPostDynamic({ now, lastPostAt: life.lastPostAt, postsToday: life.postsToday, dailyMax: config.dailyMax })) return
      const plan = planWake({ now, mood: life.mood })
      if (plan.action !== 'wake') return

      const response = await session.prompt(buildProactivePrompt({
        kind: 'daily',
        moment: '夜里醒了一下',
        state: JSON.stringify(life.mood)
      }))
      const decision = parseProactiveDecision(await extractText(response))
      life.lastProactivePromptAt = now
      if (decision.ok && decision.value.action === 'post' && dispatcher) {
        const sent = await dispatcher.postDynamic({ text: decision.value.text })
        if (sent?.ok) {
          life.postsToday = (life.postsToday ?? 0) + 1
          life.lastPostAt = now
          life.dailyPublicActions = (life.dailyPublicActions ?? 0) + 1
          logger('[character-host] 主动动态已发布')
        } else {
          logger(`[character-host] 主动动态发送失败: ${sent?.code ?? 'UNKNOWN'}`)
        }
      }
      writeJsonAtomic(paths.life, life)
    }
  })

  if (readers) {
    ingestScheduler.start()
  } else {
    logger('[character-host] 未配置 CLI 路径，事件轮询关闭')
  }
  proactiveScheduler.start()
  ctx.effect?.(() => () => {
    ingestScheduler.stop()
    proactiveScheduler.stop()
  })
  ctx.provide?.('characterHost', { session, ingestScheduler, proactiveScheduler, config })
}

export default { name: 'character-host', inject, apply }
