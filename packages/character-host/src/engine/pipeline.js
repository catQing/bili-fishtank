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
import { formatMemeReference } from '../meme/notes.js'

const SHANGHAI_DAY = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai' })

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
  sessionFor = null,
  mode = 'legacy',
  videoContext = null,
  dispatcher,
  config,
  now = Date.now(),
  maxEvents = 20,
  memories = [],
  memes = [],
  lookupMeme = null,
  onMemeUsed = null,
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

    const isDm = event.target?.kind === 'dm'
    // 评论区里有人直接 @ 她 / 回复她（msgfeed 轮询进来的）：本人找上门，不受作息和随机门限制
    const direct = event.payload?.direct === true
    const occurredAt = Date.parse(event.occurredAt)
    const maxAge = isDm
      ? Number(config.maxDmAgeMs ?? 600000)
      : direct
        ? Number(config.maxMentionAgeMs ?? 86400000)
        : Number(config.maxCommentAgeMs ?? 21600000)
    if (Number.isFinite(occurredAt) && now - occurredAt > maxAge) {
      remember(event.eventId)
      processed += 1
      persist?.(state)
      continue
    }
    if (isDm) {
      const day = SHANGHAI_DAY.format(new Date(now))
      if (state.life.dmDay !== day) {
        state.life.dmDay = day
        state.life.dmRepliesToday = 0
      }
      if (profile.dmDay !== day) {
        profile.dmDay = day
        profile.dmRepliesToday = 0
      }
      const perUserMax = Number(config.dmReplyDailyMaxPerUser ?? 5)
      const globalMax = Number(config.dmReplyDailyMax ?? 30)
      if (config.dmReplyEnabled === false || (profile.dmRepliesToday ?? 0) >= perUserMax || (state.life.dmRepliesToday ?? 0) >= globalMax) {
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

    if (!isDm && !direct && classification.intent !== 'owner' && isQuietHours(now)) {
      remember(event.eventId)
      processed += 1
      persist?.(state)
      continue
    }

    const energy = state.life.mood?.energy ?? 0.5
    const social = state.life.mood?.social ?? 0.5
    const engagement = Math.min(0.95, 0.30 + energy * 0.35 + social * 0.25 + ((profile.affinity ?? 55) - 50) / 200)
    if (!isDm && !direct && classification.intent !== 'owner' && random() > engagement) {
      remember(event.eventId)
      processed += 1
      persist?.(state)
      continue
    }
    if (!isDm && prompted >= maxPrompts && classification.intent !== 'owner') {
      remember(event.eventId)
      processed += 1
      persist?.(state)
      continue
    }

    const recalled = memoryRecall
      ? await memoryRecall(uid, event.payload?.text ?? '')
      : recallMemories(memories, { uid, text: event.payload?.text ?? '', limit: 5 })
    const split = mode === 'split' && typeof sessionFor === 'function'
    const recent = formatDialogue(profile.dialogue).split('\n').filter(Boolean)
    const scene = split
      ? (isDm ? '这是私信，只有你和 TA 能看到。' : '这是公开评论，很多人能看到；不要提及私信内容。')
      : ''
    const videoSummary = split && !isDm
      && videoContext?.bvid
      && String(videoContext.bvid) === String(event.target?.bvid)
      ? String(videoContext.summary ?? '').slice(0, 1800)
      : ''
    const messageText = event.payload?.text ?? ''
    const activeMemes = (memes ?? [])
      .filter((meme) => meme.status === 'approved' && meme.riskLevel !== 'high')
      .slice(0, 3)
    let wikiMeme = null
    if (messageText.trim() !== '' && typeof lookupMeme === 'function'
      && !activeMemes.some((meme) => messageText.includes(meme.term))) {
      try {
        wikiMeme = await lookupMeme(messageText)
        if (wikiMeme) logger('[character-host] 查梗', { term: wikiMeme.term, heat: wikiMeme.heat, source: 'gengwiki' })
      } catch {}
    }
    const memeLines = [
      ...activeMemes.map((meme) => `「${meme.term}」：${meme.meaning}`),
      ...(wikiMeme ? [formatMemeReference(wikiMeme)] : [])
    ]
    const ownerName = String(config.ownerName ?? '').trim()
    const relationship = classification.intent === 'owner' && ownerName
      ? `${relationshipFor(profile)}；你叫他「${ownerName}」`
      : relationshipFor(profile)
    // 主人的评论回复走的是 yuexi-owner 会话（和私信同一个聊天会话）：它按纯文本说话，
    // 不会遵守 JSON 契约。所以 owner 的评论也按 plain 模式发 prompt 和解析（2026-12-16 修）。
    const plainMode = split && (isDm || classification.intent === 'owner')
    const prompt = composeReplyPrompt({
      identity: config.identity,
      state: stateLine(state.life),
      relationship,
      memories: recalled.map(formatMemory),
      memes: memeLines,
      recent,
      scene,
      video: videoSummary,
      message: event.payload?.text ?? '',
      omitIdentity: split,
      omitStyle: split,
      omitRecent: split,
      plain: plainMode
    })

    let assistantText = ''
    try {
      prompted += 1
      const activeSession = split ? sessionFor(uid) : session
      logger('[character-host] prompt sent', { eventId: event.eventId, uid, prompt, mode, dm: isDm })
      const raw = await extractText(await activeSession.prompt(prompt))
      logger('[character-host] model response', { eventId: event.eventId, uid, text: raw, mode: split ? (isDm ? 'dm' : 'comment') : 'legacy' })
      if (plainMode) {
        assistantText = parsePlainReply(raw)
        if (assistantText === '') logger(isDm ? '[character-host] 私信回复为空' : '[character-host] 评论回复为空', { eventId: event.eventId })
      } else {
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
              profile.dmRepliesToday = (profile.dmRepliesToday ?? 0) + 1
            } else {
              logger('[character-host] 私信发送失败', { eventId: event.eventId, result })
            }
          } else {
            logger('[character-host] 未配置私信发送')
          }
        } else {
          logger(`[character-host] ${event.target?.kind ?? 'unknown'} 暂不支持主动回复`)
        }
      }
      if (assistantText && wikiMeme && typeof onMemeUsed === 'function') {
        const used = assistantText.includes(wikiMeme.term)
          || (wikiMeme.aliases ?? []).some((alias) => assistantText.includes(alias))
          || (wikiMeme.markers ?? []).some((marker) => assistantText.includes(marker))
        if (used) {
          try {
            await onMemeUsed(wikiMeme)
            logger('[character-host] 梗已写入 YueXimeme', { term: wikiMeme.term })
          } catch (error) {
            logger('[character-host] YueXimeme 写入失败', { term: wikiMeme.term, error: String(error?.message ?? error) })
          }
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
