/**
 * 驱力（life loop 的内驱力状态）—— 2026-12-16 加（P0）。
 *
 * 对应改造计划：life.drives = { energy, social, boredom, curiosity }
 * - 时间会推动它们：越久不动越无聊 / 越想说话，精力慢慢回升
 * - 行动会消耗或缓解它们
 * - narrateDrives() 把数值翻成给模型看的自然语言
 * 纯函数，不读写磁盘，方便单测。
 */

export const DRIVE_KEYS = ['energy', 'social', 'boredom', 'curiosity']

const DEFAULTS = { energy: 0.6, social: 0.5, boredom: 0.3, curiosity: 0.5 }

const clamp = (value, fallback = 0, min = 0, max = 1) => {
  const number = Number(value)
  if (!Number.isFinite(number)) return fallback
  return Math.min(max, Math.max(min, number))
}

export function normalizeDrives(raw = {}) {
  const source = raw && typeof raw === 'object' ? raw : {}
  return {
    energy: clamp(source.energy, DEFAULTS.energy),
    social: clamp(source.social, DEFAULTS.social),
    boredom: clamp(source.boredom, DEFAULTS.boredom),
    curiosity: clamp(source.curiosity, DEFAULTS.curiosity)
  }
}

// 每小时变化：精力 +0.06/h、社交 +0.03/h、无聊 +0.09/h、好奇 +0.02/h
const HOURLY = { energy: 0.06, social: 0.03, boredom: 0.09, curiosity: 0.02 }

export function advanceDrives(drives, { elapsedMs = 0 } = {}) {
  const base = normalizeDrives(drives)
  const hours = Math.max(0, Number(elapsedMs) || 0) / 3600000
  return normalizeDrives({
    energy: base.energy + HOURLY.energy * hours,
    social: base.social + HOURLY.social * hours,
    boredom: base.boredom + HOURLY.boredom * hours,
    curiosity: base.curiosity + HOURLY.curiosity * hours
  })
}

export const ACTION_DELTAS = {
  watch: { energy: -0.05, boredom: -0.25, curiosity: -0.05 },
  browse: { energy: -0.01, boredom: -0.05, social: 0.02 },
  read_comments: { energy: -0.01, boredom: -0.04, social: 0.02 },
  comment: { energy: -0.03, social: -0.15, boredom: -0.05 },
  reply: { energy: -0.02, social: -0.12 },
  dm: { energy: -0.02, social: -0.10 },
  share: { energy: -0.02, social: -0.10, boredom: -0.05 },
  share_comment: { energy: -0.02, social: -0.10, boredom: -0.05 },
  dynamic: { energy: -0.03, social: -0.08 },
  diary: { energy: -0.03, boredom: -0.10, social: -0.05 },
  remember: { energy: -0.01 },
  learn_meme: { energy: -0.01, curiosity: -0.05 },
  mention_received: { energy: 0.02, social: -0.20, boredom: -0.05 },
  idle: { boredom: 0.08, social: 0.03 }
}

export function applyDriveAction(drives, action) {
  const base = normalizeDrives(drives)
  const delta = ACTION_DELTAS[action]
  if (!delta) return base
  return normalizeDrives({
    energy: base.energy + (delta.energy ?? 0),
    social: base.social + (delta.social ?? 0),
    boredom: base.boredom + (delta.boredom ?? 0),
    curiosity: base.curiosity + (delta.curiosity ?? 0)
  })
}

export function driveWants(drives) {
  const d = normalizeDrives(drives)
  const wants = []
  if (d.boredom >= 0.6) wants.push('bored')
  if (d.social >= 0.65) wants.push('social')
  if (d.curiosity >= 0.7) wants.push('curious')
  if (d.energy <= 0.25) wants.push('tired')
  return wants
}

export function narrateDrives(drives) {
  const d = normalizeDrives(drives)
  const parts = []
  if (d.boredom >= 0.6) parts.push('有点无聊，想找点新东西看')
  else if (d.boredom <= 0.25) parts.push('不无聊')
  if (d.social >= 0.65) parts.push('有点想跟人说话')
  if (d.energy <= 0.25) parts.push('有点累，不太想动')
  if (d.curiosity >= 0.7) parts.push('对新鲜事挺好奇')
  return parts.join('；') || '状态平稳'
}
