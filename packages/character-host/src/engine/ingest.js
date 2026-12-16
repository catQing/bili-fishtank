function isOwnEvent(event, selfUid) {
  return selfUid !== '' && String(event?.actor?.uid ?? '') === String(selfUid)
}

function sessionTalkerId(session) {
  const value = session?.talker_id ?? session?.talkerId ?? session?.uid
  if (value === undefined || value === null) return null
  const text = String(value).trim()
  return /^\d+$/.test(text) && text !== '0' ? text : null
}

export async function pollInbox({
  cookie,
  config,
  inbox,
  selfUid = '',
  readComments,
  listSessions,
  readMessages,
  readMsgfeed,
  logger = () => {}
} = {}) {
  let added = 0
  let skipped = 0
  const errors = []

  for (const bvid of config.watchBvids ?? []) {
    try {
      const result = await readComments({ bvid, sort: 'time', ps: 20, pn: 1, cookie })
      if (result?.ok === false) {
        errors.push({ scope: 'comments', bvid, code: result.code ?? 'UNKNOWN', message: result.message ?? '' })
        logger(`[character-host] 评论轮询失败 ${bvid}: ${result.code ?? 'UNKNOWN'} ${result.message ?? ''}`)
        continue
      }
      for (const event of result?.data?.events ?? []) {
        if (isOwnEvent(event, selfUid)) continue
        if (await inbox.append(event)) added += 1
        else skipped += 1
      }
    } catch (error) {
      errors.push({ scope: 'comments', bvid, code: error?.code ?? 'UNKNOWN', message: error?.message ?? String(error) })
      logger(`[character-host] 评论轮询失败 ${bvid}: ${error?.message ?? error}`)
    }
  }

  if (config.dmEnabled !== false) {
    try {
      const sessions = await listSessions({ cookie, size: Math.max(1, Math.min(100, config.dmSessions ?? 5)) })
      if (sessions?.ok === false) {
        errors.push({ scope: 'sessions', code: sessions.code ?? 'UNKNOWN', message: sessions.message ?? '' })
        logger(`[character-host] 私信会话轮询失败: ${sessions.code ?? 'UNKNOWN'} ${sessions.message ?? ''}`)
      }
      const candidates = (sessions?.data?.sessions ?? []).slice(0, Math.max(1, config.dmSessions ?? 5))
      for (const session of candidates) {
        const talkerId = sessionTalkerId(session)
        if (!talkerId) continue
        const sessionType = Number(session.session_type) === 2 ? 2 : 1
        try {
          const result = await readMessages({ talkerId, sessionType, size: 20, cookie })
          if (result?.ok === false) {
            errors.push({ scope: 'dm', talkerId, code: result.code ?? 'UNKNOWN', message: result.message ?? '' })
            logger(`[character-host] 私信轮询失败 ${talkerId}: ${result.code ?? 'UNKNOWN'} ${result.message ?? ''}`)
            continue
          }
          for (const event of result?.data?.events ?? []) {
            if (isOwnEvent(event, selfUid)) continue
            if (await inbox.append(event)) added += 1
            else skipped += 1
          }
        } catch (error) {
          errors.push({ scope: 'dm', talkerId, code: error?.code ?? 'UNKNOWN', message: error?.message ?? String(error) })
          logger(`[character-host] 私信轮询失败 ${talkerId}: ${error?.message ?? error}`)
        }
      }
    } catch (error) {
      errors.push({ scope: 'sessions', code: error?.code ?? 'UNKNOWN', message: error?.message ?? String(error) })
      logger(`[character-host] 私信会话轮询失败: ${error?.message ?? error}`)
    }
  }

  // @ 我的 / 回复我的：评论区里有人点名找她时，靠 msgfeed 轮询拉进来（2026-12-16 加）。
  // 之前只轮询 watchBvids（空）和私信，评论区的 @ 与回复从来没被采集过。
  if (typeof readMsgfeed === 'function') {
    for (const kind of ['at', 'reply']) {
      try {
        const result = await readMsgfeed({ kind, ps: 20, pn: 1, cookie })
        if (result?.ok === false) {
          errors.push({ scope: 'msgfeed', kind, code: result.code ?? 'UNKNOWN', message: result.message ?? '' })
          logger(`[character-host] 提及轮询失败 ${kind}: ${result.code ?? 'UNKNOWN'} ${result.message ?? ''}`)
          continue
        }
        for (const event of result?.data?.events ?? []) {
          if (isOwnEvent(event, selfUid)) continue
          if (await inbox.append(event)) added += 1
          else skipped += 1
        }
      } catch (error) {
        errors.push({ scope: 'msgfeed', kind, code: error?.code ?? 'UNKNOWN', message: error?.message ?? String(error) })
        logger(`[character-host] 提及轮询失败 ${kind}: ${error?.message ?? error}`)
      }
    }
  }

  return { added, skipped, errors }
}
