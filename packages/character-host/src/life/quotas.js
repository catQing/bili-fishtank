/**
 * 今日额度（life loop 用）—— 2026-12-16 加（P0）。
 * 只读 life/config 算「已用 / 上限」；硬校验在工具层（P1）做。
 */
const DAY_MS = 86400000

const num = (value, fallback) => (Number.isFinite(Number(value)) ? Number(value) : fallback)

export function computeDailyQuotas({ life = {}, config = {}, today = '', dayOf = () => '' } = {}) {
  const day = String(today ?? '')
  const sameDay = (key) => day !== '' && String(life[key] ?? '') === day
  const actions = Array.isArray(life.recentActions) ? life.recentActions : []
  const watchedLog = Array.isArray(life.watchedLog) ? life.watchedLog : []

  const watchesUsed = watchedLog.filter((row) => dayOf(row?.watchedAt) === day).length
  const diariesUsed = actions.filter((row) => row?.type === 'diary' && dayOf(row?.at) === day).length

  return {
    comments: {
      used: sameDay('engagementDay') ? num(life.autonomousRepliesToday, 0) : 0,
      max: num(config.autonomousRepliesPerDay, 200)
    },
    shares: {
      used: sameDay('shareDay') ? num(life.shareCount, 0) : 0,
      max: num(config.shareDailyMax, 6)
    },
    mentionShares: {
      used: sameDay('mentionDay') ? num(life.mentionCount, 0) : 0,
      max: num(config.shareDailyMax, 6)
    },
    dmProactive: {
      used: sameDay('dmProactiveDay') ? num(life.dmProactiveCount, 0) : 0,
      max: 2
    },
    dynamics: {
      used: sameDay('postsDay') ? num(life.postsToday, 0) : 0,
      max: num(config.dailyMax, 1)
    },
    watches: {
      used: watchesUsed,
      max: Math.max(1, Math.round(DAY_MS / Math.max(60000, num(config.browseMs, 3600000))))
    },
    diaries: {
      used: diariesUsed,
      max: Math.max(1, Math.round(DAY_MS / Math.max(60000, num(config.diaryMs, 21600000))))
    }
  }
}
