import { reduce } from './reducer.js'
import { initialUserProfile } from '../store/state.js'
import { classifyByRules } from './classifier.js'
import { applyAffinity } from './affinity.js'
import { composeReplyPrompt, parsePlainReply } from './prompt.js'
import { parseReplyDecision } from './reply-contract.js'
import { recallMemories } from '../memory/notes.js'
import { driftMood, applyMoodImpact } from './mood.js'
import { isQuietHours } from './night-plan.js'
import { describeMood, moodCause, formatRelationship, formatMemory, formatDialogue, rememberDialogue } from './expression.js'

const SHANGHAI_DAY = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai' })
const COMMENT_SYSTEM = '你是一个 B 站角色回复生成器。严格按用户消息的要求输出 JSON，不要聊天，不要输出解释。'

function jsonSlice(text) {
  const start = text.indexOf('{')
  const end = text.lastIndexOf('}')
  return start === -1 || end <= start ? text : text.slice(start, end + 1)
}

export async function extractText(value) {
  if (value === undefined || value === null) return ''
  if (typeof value === 'string') return value
  if (Array.isArray(value)) {
    const parts = []
    for (const item of value) parts.push(await extractText(item))
    return parts.filter(Boolean).join('\n')
  }
  if (value.result) return extractText(await value.result)
  if (typeof value.text === 'string') return value.text
  if (typeof value.output === 'string') return value.output
  if (typeof value.content === 'string') return value.content
  if (Array.isArray(value.content)) {
    return value.content
      .filter((part) => part?.type === 'text' && typeof part.text === 'string')
      .map((part) => part.text)
      .join('\n')
  }
  if (value.message) return extractText(value.message)
  if (value.data) return extractText(value.data)
  return ''
}

function relationshipFor(profile) {
  return formatRelationship(profile)
}

function stateLine(life) {
  return `${describeMood(life.mood, life.moodCause)}；地点：${life.location ?? '鱼缸角落'}`
}

export async function processInbox({
  inbox,
  life,
  users,
  session,
  ownerSession = null,
  oneShot = null,
  mode = 'legacy',
  dispatcher,
  config,
  now = Date.now(),
  maxEvents = 20,
  memories = [],
  memes = [],
  memoryRecall = null,
  random = Math.random,
  maxPrompts = 3,
  persist,
  logger = () => {}
}) {
  const state = { life, users }
  state.life.mood = driftMood(state.life.mood ?? {}, {
    baseline: state.life.baseline ?? state.life.mood ?? {},
    now
  })
  const handled = new Set(life.handledEvents ?? [])
  const remember = (eventId) => {
    handled.add(eventId)
    state.life.handledEvents = [...handled].slice(-5000)
  }
  const pending = (await inbox.pending()).filter((event) => !handled.has(event.eventId)).slice(0, maxEvents)
  let processed = 0
  let replies = 0
  let prompted = 0

  for (const event of pending) {
    const uid = String(event.actor?.uid ?? '')
    if (!uid) {
      remember(event.eventId)
      continue
    }

    const reduced = reduce(state, event)
    state.life = reduced.state.life
    state.users = reduced.state.users

    const classification = classifyByRules(event.payload?.text ?? '', { uid, ownerUid: config.ownerUid })
    state.life.mood = applyMoodImpact(state.life.mood, classification)
    state.life.moodCause = moodCause(classification)
    state.life.moodChangedAt = now
    const profile = applyAffinity(state.users[uid] ?? initialUserProfile(uid), classification, now)
    state.users[uid] = profile

    if (event.payload?.observedOnly === true) {
      remember(event.eventId)
      processed += 1
      persist?.(state)
      continue
    }

    const autonomous = event.payload?.autonomous === true
    if (autonomous && classification.intent !== 'owner') {
      const day = SHANGHAI_DAY.format(new Date(now))
      if (state.life.engagementDay !== day) {
        state.life.engagementDay = day
        state.life.autonomousRepliesToday = 0
      }
      const watched = state.life.lastWatched
      const fresh = watched
        && event.target?.kind === 'video'
        && watched.bvid === event.target.bvid
        && now - (watched.watchedAt ?? 0) < 3 * 3600000
      const cap = Number(config.autonomousRepliesPerDay ?? 5)
      const gap = now - (state.life.lastAutonomousReplyAt ?? 0) < Number(config.autonomousReplyGapMs ?? 1800000)
      if (!fresh || (state.life.autonomousRepliesToday ?? 0) >= cap || gap) {
        remember(event.eventId)
        processed += 1
        persist?.(state)
        continue
      }
      state.life.autonomousRepliesToday = (state.life.autonomousRepliesToday ?? 0) + 1
      state.life.lastAutonomousReplyAt = now
    }

    if (event.target?.kind === 'dm') {
      const day = SHANGHAI_DAY.format(new Date(now))
      if (state.life.dmDay !== day) {
        state.life.dmDay = day
        state.life.dmRepliesToday = 0
      }
      const owner = String(config.ownerUid ?? '')
      const dmMax = Number(config.dmReplyDailyMax ?? 10)
      if (!owner || uid !== owner || config.dmReplyEnabled === false || (state.life.dmRepliesToday ?? 0) >= dmMax) {
        remember(event.eventId)
        processed += 1
        persist?.(state)
        continue
      }
    }

    const muted = profile.ignoreUntil !== null && profile.ignoreUntil > now
    if (classification.shouldReply === 'no' || classification.boundary === 'harassment' || classification.boundary === 'sexual' || muted) {
      remember(event.eventId)
      processed += 1
      persist?.(state)
      continue
    }

    if (classification.intent !== 'owner' && isQuietHours(now)) {
      remember(event.eventId)
      processed += 1
      persist?.(state)
      continue
    }

    const energy = state.life.mood?.energy ?? 0.5
    const social = state.life.mood?.social ?? 0.5
    const engagement = Math.min(0.95, 0.15 + energy * 0.35 + social * 0.25 + ((profile.affinity ?? 55) - 50) / 200)
    if (classification.intent !== 'owner' && random() > engagement) {
      remember(event.eventId)
      processed += 1
      persist?.(state)
      continue
    }
    if (prompted >= maxPrompts && classification.intent !== 'owner') {
      remember(event.eventId)
      processed += 1
      persist?.(state)
      continue
    }

    const recalled = memoryRecall
      ? await memoryRecall(uid, event.payload?.text ?? '')
      : recallMemories(memories, { uid, text: event.payload?.text ?? '', limit: 5 })
    const split = mode === 'split' && ownerSession && typeof oneShot === 'function'
    const ownerDm = split && event.target?.kind === 'dm'
    const recent = formatDialogue(profile.dialogue).split('\n').filter(Boolean)
    const prompt = composeReplyPrompt({
      identity: config.identity,
      state: stateLine(state.life),
      relationship: relationshipFor(profile),
      memories: recalled.map(formatMemory),
      memes: (memes ?? [])
        .filter((meme) => meme.status === 'approved' && meme.riskLevel !== 'high')
        .slice(0, 3)
        .map((meme) => `「${meme.term}」：${meme.meaning}`),
      recent,
      message: event.payload?.text ?? '',
      omitIdentity: ownerDm,
      omitStyle: ownerDm,
      omitRecent: ownerDm,
      plain: ownerDm
    })

    let assistantText = ''
    try {
      prompted += 1
      logger('[character-host] prompt sent', { eventId: event.eventId, uid, prompt, mode, ownerDm })
      if (ownerDm) {
        const response = await ownerSession.prompt(prompt)
        const raw = await extractText(response)
        logger('[character-host] model response', { eventId: event.eventId, uid, text: raw, mode: 'owner' })
        assistantText = parsePlainReply(raw)
        if (assistantText === '') logger('[character-host] 主人回复为空', { eventId: event.eventId })
      } else {
        const raw = split
          ? await oneShot({ prompt, system: COMMENT_SYSTEM, purpose: 'comment' })
          : await extractText(await session.prompt(prompt))
        logger('[character-host] model response', { eventId: event.eventId, uid, text: raw, mode: split ? 'comment' : 'legacy' })
        const decision = parseReplyDecision(jsonSlice(raw))
        if (!decision.ok) {
          logger('[character-host] 回复 JSON 不合法', { eventId: event.eventId, reason: decision.reason })
        } else if (decision.value.action === 'reply') {
          assistantText = decision.value.text
        }
      }

      if (assistantText) {
        if (event.target?.kind === 'video') {
          if (dispatcher) {
            const result = await dispatcher.sendComment({
              oid: event.target.oid,
              bvid: event.target.bvid,
              message: assistantText,
              root: event.target.root,
              parent: event.target.parent,
              type: event.target.type ?? 1
            })
            if (result?.ok) replies += 1
            else logger('[character-host] 评论发送失败', { eventId: event.eventId, result })
          } else {
            logger('[character-host] 未配置 dispatcher，跳过评论发送')
          }
        } else if (event.target?.kind === 'dm') {
          if (dispatcher) {
            const result = await dispatcher.sendDm({ toUid: uid, message: assistantText })
            if (result?.ok) {
              replies += 1
              state.life.dmRepliesToday = (state.life.dmRepliesToday ?? 0) + 1
            } else {
              logger('[character-host] 私信发送失败', { eventId: event.eventId, result })
            }
          } else {
            logger('[character-host] 未配置 dispatcher，跳过私信发送')
          }
        } else {
          logger(`[character-host] ${event.target?.kind ?? 'unknown'} 暂不支持主动回复`)
        }
      }
      rememberDialogue(profile, 'user', event.payload?.text ?? '', now)
      if (assistantText) rememberDialogue(profile, 'assistant', assistantText, now)
      remember(event.eventId)
      processed += 1
      persist?.(state)
    } catch (error) {
      logger('[character-host] 处理事件失败', {
        eventId: event.eventId,
        error: String(error?.message ?? error),
        code: error?.code ?? null,
        details: error?.details ?? error?.data ?? null,
        stack: String(error?.stack ?? '').slice(0, 2000)
      })
    }
  }

  state.life.handledEvents = [...handled].slice(-5000)
  persist?.(state)
  return { life: state.life, users: state.users, processed, replies }
}
