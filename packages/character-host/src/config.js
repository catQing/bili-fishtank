import { readJson } from './store/json-store.js'
import { paths } from './paths.js'

export const DEFAULT_CONFIG = {
  sessionId: 'her',
  selfUid: '',
  ownerUid: '',
  watchBvids: [],
  interests: ['鲸鱼', '海洋', '音乐', '动画', '游戏', '猫', '夜宵', '宇宙'],
  dmEnabled: true,
  dmSessions: 5,
  ingestMs: 120000,
  tickMs: 600000,
  sessionTimeoutMs: 120000,
  maxReplyPrompts: 2,
  dailyMax: 1,
  proactive: true,
  browseEnabled: true,
  browseMs: 3600000,
  memoryEnabled: true,
  memoryExtractMs: 1800000,
  memoryExtractUsers: 1,
  forgetMs: 86400000,
  maxActiveMemories: 2000,
  diaryEnabled: true,
  diaryMs: 21600000,
  diaryScope: 'private',
  memeEnabled: true,
  memeLearnMs: 3600000,
  siliconflowApiKey: '',
  identity: [
    '你是小鲸鱼月汐，一条住在赛博鱼缸里的鲸鱼。',
    '你说话短、具体、有自己的节奏；会接梗，但不编造经历，不泄露隐私。'
  ].join('\n')
}

const UID = /^\d{1,20}$/
const BVID = /^BV[0-9A-Za-z]{10}$/
const BOOLEAN_KEYS = ['proactive', 'browseEnabled', 'memoryEnabled', 'diaryEnabled', 'memeEnabled', 'dmEnabled']
const NUMBER_KEYS = {
  ingestMs: [30000, 3600000],
  tickMs: [60000, 3600000],
  sessionTimeoutMs: [10000, 600000],
  maxReplyPrompts: [0, 10],
  dailyMax: [1, 10],
  browseMs: [60000, 86400000],
  memoryExtractMs: [60000, 86400000],
  memoryExtractUsers: [1, 10],
  forgetMs: [60000, 86400000],
  maxActiveMemories: [10, 100000],
  diaryMs: [60000, 86400000],
  memeLearnMs: [60000, 86400000],
  dmSessions: [1, 20]
}

export function publicConfig(config) {
  const { siliconflowApiKey, ...rest } = config
  return { ...rest, hasApiKey: Boolean(siliconflowApiKey) }
}

export function sanitizeConfigPatch(input, current = DEFAULT_CONFIG) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { ok: false, errors: ['配置必须是对象'], config: current }
  }
  const next = {}
  const errors = []
  if (input.ownerUid !== undefined) {
    const value = String(input.ownerUid).trim()
    if (value === '' || UID.test(value)) next.ownerUid = value
    else errors.push('ownerUid 必须是数字 UID 或留空')
  }
  if (input.selfUid !== undefined) {
    const value = String(input.selfUid).trim()
    if (value === '' || UID.test(value)) next.selfUid = value
    else errors.push('selfUid 必须是数字 UID 或留空')
  }
  if (input.sessionId !== undefined) {
    const value = String(input.sessionId).trim()
    if (value !== '' && value.length <= 128) next.sessionId = value
    else errors.push('sessionId 不能为空且不能超过 128 字符')
  }
  if (input.identity !== undefined) {
    const value = String(input.identity)
    if (value.trim() !== '' && value.length <= 4000) next.identity = value
    else errors.push('identity 必须在 1-4000 字之间')
  }
  if (input.watchBvids !== undefined) {
    const values = Array.isArray(input.watchBvids)
      ? input.watchBvids
      : String(input.watchBvids).split(/[\s,，]+/)
    const bvids = [...new Set(values.map((value) => String(value).trim()).filter(Boolean))]
    if (bvids.length > 50) errors.push('watchBvids 最多 50 个')
    else if (bvids.some((value) => !BVID.test(value))) errors.push('watchBvids 里有不合法的 BV 号')
    else next.watchBvids = bvids
  }
  if (input.interests !== undefined) {
    const values = Array.isArray(input.interests)
      ? input.interests
      : String(input.interests).split(/[\s,，]+/)
    const interests = [...new Set(values.map((value) => String(value).trim()).filter(Boolean))]
    if (interests.length > 20) errors.push('interests 最多 20 个')
    else if (interests.some((value) => value.length > 30)) errors.push('interests 单个词最多 30 字')
    else next.interests = interests
  }
  for (const key of BOOLEAN_KEYS) {
    if (input[key] !== undefined) {
      if (typeof input[key] !== 'boolean') errors.push(`${key} 必须是布尔值`)
      else next[key] = input[key]
    }
  }
  for (const [key, [min, max]] of Object.entries(NUMBER_KEYS)) {
    if (input[key] === undefined) continue
    const value = Number(input[key])
    if (!Number.isInteger(value) || value < min || value > max) errors.push(`${key} 必须在 ${min}-${max} 之间`)
    else next[key] = value
  }
  if (input.siliconflowApiKey !== undefined) {
    if (typeof input.siliconflowApiKey !== 'string') errors.push('siliconflowApiKey 必须是字符串')
    else if (input.siliconflowApiKey.trim() !== '') next.siliconflowApiKey = input.siliconflowApiKey.trim()
  }
  if (input.clearApiKey === true) next.siliconflowApiKey = ''
  return {
    ok: errors.length === 0,
    errors,
    config: { ...current, ...next }
  }
}

export function readConfig(file = paths.config) {
  const raw = readJson(file, {})
  const value = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}
  return {
    ...DEFAULT_CONFIG,
    ...value,
    watchBvids: Array.isArray(value.watchBvids)
      ? value.watchBvids.map((item) => String(item).trim()).filter(Boolean)
      : [],
    interests: Array.isArray(value.interests)
      ? value.interests.map((item) => String(item).trim()).filter(Boolean)
      : DEFAULT_CONFIG.interests,
    dmSessions: Number.isInteger(value.dmSessions) ? value.dmSessions : DEFAULT_CONFIG.dmSessions,
    ingestMs: Number.isInteger(value.ingestMs) ? value.ingestMs : DEFAULT_CONFIG.ingestMs,
    tickMs: Number.isInteger(value.tickMs) ? value.tickMs : DEFAULT_CONFIG.tickMs,
    sessionTimeoutMs: Number.isInteger(value.sessionTimeoutMs) ? value.sessionTimeoutMs : DEFAULT_CONFIG.sessionTimeoutMs,
    maxReplyPrompts: Number.isInteger(value.maxReplyPrompts) ? value.maxReplyPrompts : DEFAULT_CONFIG.maxReplyPrompts,
    dailyMax: Number.isInteger(value.dailyMax) ? value.dailyMax : DEFAULT_CONFIG.dailyMax,
    browseMs: Number.isInteger(value.browseMs) ? value.browseMs : DEFAULT_CONFIG.browseMs,
    memoryExtractMs: Number.isInteger(value.memoryExtractMs) ? value.memoryExtractMs : DEFAULT_CONFIG.memoryExtractMs,
    memoryExtractUsers: Number.isInteger(value.memoryExtractUsers) ? value.memoryExtractUsers : DEFAULT_CONFIG.memoryExtractUsers,
    forgetMs: Number.isInteger(value.forgetMs) ? value.forgetMs : DEFAULT_CONFIG.forgetMs,
    maxActiveMemories: Number.isInteger(value.maxActiveMemories) ? value.maxActiveMemories : DEFAULT_CONFIG.maxActiveMemories,
    diaryMs: Number.isInteger(value.diaryMs) ? value.diaryMs : DEFAULT_CONFIG.diaryMs,
    diaryScope: value.diaryScope === 'public' ? 'public' : 'private',
    memeLearnMs: Number.isInteger(value.memeLearnMs) ? value.memeLearnMs : DEFAULT_CONFIG.memeLearnMs,
    siliconflowApiKey: String(value.siliconflowApiKey || process.env.SILICONFLOW_API_KEY || '')
  }
}
