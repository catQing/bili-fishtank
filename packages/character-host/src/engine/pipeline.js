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
  return `${describeMood(life.mood, life.moodCause)}；地点：${life.location ?? '自己的小屋'}`
}

export async function processInbox({
  inbox,
  life,
  users,
  session,
  sessionFor = null,
  mode = 'legacy',
  videoContext = null,
  resolveVideoContext = null,
  dispatcher,
  config,
  now = Date.now(),
  maxEvents = 20,
  memories = [],
  memes = [],
  lookupMeme = null,
  onMemeUsed = null,
  onMemeLookup = null,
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
    state.life.handledEvents = [...handled].slice(-2500)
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
    if (autonomous) {
      // 2026-12-16 主人要求：关掉「主动热评回复」。
      // 看视频时顺手抓下来的热评（payload.autonomous）只当观察素材（日记/梗学习仍可用），
      // 不再主动去评论或楼中楼回复。别人在她的评论下回复她 / @ 她走 msgfeed（payload.direct），不受影响。
      remember(event.eventId)
      processed += 1
      persist?.(state)
      continue
    }

    // 2026-12-18：记录最近互动（主人 + 别人；life loop 的 prompt 会带上，写动态时可以吐槽/念叨）
    const interaction = {
      at: now,
      uid,
      kind: event.target?.kind === 'dm' ? 'dm' : 'comment',
      owner: classification.intent === 'owner',
      sentiment: classification.sentiment,
      their: String(event.payload?.text ?? '').slice(0, 160),
      her: ''
    }
    state.life.recentInteractions = [...(state.life.recentInteractions ?? []), interaction].slice(-12)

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
      const ownerUid = String(config.ownerUid ?? '')
      const isOwnerDm = ownerUid !== '' && String(uid) === ownerUid
      // 2026-12-17：主人不受「每个用户每天回复上限」限制（之前主人第 6 条起会被静默丢掉）
      const perUserMax = isOwnerDm ? Infinity : Number(config.dmReplyDailyMaxPerUser ?? 10)
      const globalMax = Number(config.dmReplyDailyMax ?? 30)
      if (config.dmReplyEnabled === false || (profile.dmRepliesToday ?? 0) >= perUserMax || (state.life.dmRepliesToday ?? 0) >= globalMax) {
        logger('[character-host] 私信回复跳过（达上限）', {
          uid,
          owner: isOwnerDm,
          userRepliesToday: profile.dmRepliesToday ?? 0,
          perUserMax: isOwnerDm ? null : perUserMax,
          globalRepliesToday: state.life.dmRepliesToday ?? 0,
          globalMax
        })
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
    let videoSummary = split && !isDm
      && videoContext?.bvid
      && String(videoContext.bvid) === String(event.target?.bvid)
      ? String(videoContext.summary ?? '').slice(0, 1800)
      : ''
    // 被 @ / 被回复时，如果那个视频不是刚看过的，先去看一眼再回答（2026-12-16 加）
    if (!videoSummary && split && !isDm && event.target?.kind === 'video' && event.target?.bvid
      && typeof resolveVideoContext === 'function') {
      try {
        videoSummary = String((await resolveVideoContext(event)) ?? '').slice(0, 1800)
      } catch {}
    }
    const messageText = event.payload?.text ?? ''
    const activeMemes = (memes ?? [])
      .filter((meme) => meme.status === 'approved' && meme.riskLevel !== 'high')
      .slice(0, 3)
    let wikiMeme = null
    if (messageText.trim() !== '' && typeof lookupMeme === 'function'
      && !activeMemes.some((meme) => messageText.includes(meme.term))) {
      try {
        wikiMeme = await lookupMeme(messageText)
        if (wikiMeme) {
          logger('[character-host] 查梗', { term: wikiMeme.term, heat: wikiMeme.heat, sources: wikiMeme.sources ?? [] })
          // 查到的梗回写知识库（回写失败不影响回复）
          try { onMemeLookup?.(wikiMeme) } catch {}
        }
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
      interaction.her = String(assistantText ?? '').slice(0, 220)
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
      // 2026-12-17：可重试的失败（模型流中断 / 超时）不要立刻把消息吞掉——下次轮询再试，最多 3 次
      const failures = state.life.eventFailures && typeof state.life.eventFailures === 'object' ? { ...state.life.eventFailures } : {}
      const attempts = (Number(failures[event.eventId]) || 0) + 1
      failures[event.eventId] = attempts
      const keys = Object.keys(failures)
      if (keys.length > 200) {
        for (const key of keys.slice(0, keys.length - 200)) delete failures[key]
      }
      state.life.eventFailures = failures
      if (attempts >= 3) {
        remember(event.eventId)
        logger('[character-host] 事件重试次数用尽，放弃', { eventId: event.eventId, attempts })
      }
      persist?.(state)
    }
  }

  state.life.handledEvents = [...handled].slice(-2500)
  persist?.(state)
  return { life: state.life, users: state.users, processed, replies }
}
