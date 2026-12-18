import { readJson } from './store/json-store.js'
import { paths } from './paths.js'

export const DEFAULT_CONFIG = {
  sessionId: 'xiaojingyu-yuexi-v4',
  legacySessionId: 'xiaojingyu-yuexi-v3',
  userSessionPrefix: 'yuexi',
  ownerChatSessionId: 'yuexi-owner',
  watchSessionId: 'yuexi-watch',
  ownerWorkspaceTitle: 'YueXi',
  commentWorkspaceTitle: "YueXi's comment section",
  sessionCwd: paths.work,
  commentSessionCwd: paths.comments,
  sessionMode: 'split',
  agentPreset: 'yuexi',
  modelProvider: 'google',
  model: 'gemini-3.5-flash-lite',
  selfUid: '',
  ownerUid: '',
  ownerName: '',
  watchBvids: [],
  dmEnabled: true,
  logEnabled: false,
  dmReplyEnabled: true,
  dmPushEnabled: false,
  dmReplyDailyMax: 30,
  dmReplyDailyMaxPerUser: 10,
  maxDmAgeMs: 600000,
  maxCommentAgeMs: 21600000,
  maxMentionAgeMs: 86400000,
  dmSessions: 5,
  ingestMs: 120000,
  tickMs: 600000,
  sessionTimeoutMs: 120000,
  maxReplyPrompts: 200,
  maxReplyEvents: 200,
  dailyMax: 1,
  proactive: true,
  browseEnabled: true,
  browseMs: 3600000,
  autonomousRepliesPerDay: 200,
  autonomousReplyGapMs: 300000,
  shareEnabled: true,
  shareChannel: 'both',
  shareDailyMax: 6,
  shareGapMs: 3600000,
  memoryEnabled: true,
  memoryExtractMs: 1800000,
  memoryExtractUsers: 5,
  forgetMs: 86400000,
  maxActiveMemories: 2000,
  diaryEnabled: true,
  diaryMs: 21600000,
  diaryScope: 'private',
  memeEnabled: true,
  memeLearnMs: 3600000,
  lifeLoopEnabled: false,
  lifeWatchDeep: true,
  // 超过这个时长（秒）的视频先跳过不看（bili_watch 返回 TOO_LONG）
  lifeWatchMaxDurationSec: 300,
  lifeHeartbeatMs: 2700000,
  lifeDriveWakeEnabled: true,
  lifeNightQuiet: true,
  lifeMaxToolCalls: 3,
  lifeSkipChance: 0.12,
  lifeMediaKeepDays: 7,
  siliconflowApiKey: '',
  identity: [
    '你是小鲸鱼月汐，一个可爱的赛博仿生女孩（鲸鱼娘）。',
    '你说话短、具体、有自己的节奏；会接梗，但不编造经历，不泄露隐私。'
  ].join('\n')
}

const UID = /^\d{1,20}$/
const BVID = /^BV[0-9A-Za-z]{10}$/
const BOOLEAN_KEYS = ['proactive', 'browseEnabled', 'memoryEnabled', 'diaryEnabled', 'memeEnabled', 'dmEnabled', 'dmReplyEnabled', 'dmPushEnabled', 'shareEnabled', 'logEnabled', 'lifeLoopEnabled', 'lifeWatchDeep', 'lifeDriveWakeEnabled', 'lifeNightQuiet']
const NUMBER_KEYS = {
  ingestMs: [30000, 3600000],
  tickMs: [60000, 3600000],
  sessionTimeoutMs: [10000, 600000],
  maxReplyPrompts: [0, 200],
  maxReplyEvents: [1, 500],
  dailyMax: [1, 10],
  browseMs: [60000, 86400000],
  lifeWatchMaxDurationSec: [60, 3600],
  autonomousRepliesPerDay: [0, 200],
  autonomousReplyGapMs: [0, 86400000],
  memoryExtractMs: [60000, 86400000],
  memoryExtractUsers: [1, 10],
  forgetMs: [60000, 86400000],
  maxActiveMemories: [10, 100000],
  diaryMs: [60000, 86400000],
  memeLearnMs: [60000, 86400000],
  dmSessions: [1, 20],
  dmReplyDailyMax: [0, 100],
  dmReplyDailyMaxPerUser: [0, 100],
  maxDmAgeMs: [60000, 86400000],
  maxCommentAgeMs: [60000, 604800000],
  maxMentionAgeMs: [60000, 604800000],
  shareDailyMax: [0, 20],
  shareGapMs: [60000, 86400000],
  lifeHeartbeatMs: [600000, 21600000],
  lifeMaxToolCalls: [1, 10]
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
  if (input.legacySessionId !== undefined) {
    const value = String(input.legacySessionId).trim()
    if (value !== '' && value.length <= 128) next.legacySessionId = value
    else errors.push('legacySessionId 不能为空且不能超过 128 字符')
  }
  if (input.sessionMode !== undefined) {
    if (!['split', 'legacy'].includes(input.sessionMode)) errors.push('sessionMode 必须是 split/legacy')
    else next.sessionMode = input.sessionMode
  }
  for (const key of ['agentPreset', 'modelProvider', 'model', 'userSessionPrefix', 'ownerChatSessionId', 'watchSessionId', 'ownerWorkspaceTitle', 'commentWorkspaceTitle']) {
    if (input[key] === undefined) continue
    const value = String(input[key]).trim()
    if (value !== '' && value.length <= 128) next[key] = value
    else errors.push(`${key} 不能为空且不能超过 128 字符`)
  }
  if (input.commentSessionCwd !== undefined) {
    const value = String(input.commentSessionCwd).trim()
    if (value !== '' && value.length <= 1024) next.commentSessionCwd = value
    else errors.push('commentSessionCwd 不能为空且不能超过 1024 字符')
  }
  if (input.ownerName !== undefined) {
    const value = String(input.ownerName).trim()
    if (value.length <= 50) next.ownerName = value
    else errors.push('ownerName 最多 50 字')
  }
  if (input.shareChannel !== undefined) {
    if (!['dm', 'comment', 'both'].includes(input.shareChannel)) errors.push('shareChannel 必须是 dm/comment/both')
    else next.shareChannel = input.shareChannel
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
    dmSessions: Number.isInteger(value.dmSessions) ? value.dmSessions : DEFAULT_CONFIG.dmSessions,
    ingestMs: Number.isInteger(value.ingestMs) ? value.ingestMs : DEFAULT_CONFIG.ingestMs,
    tickMs: Number.isInteger(value.tickMs) ? value.tickMs : DEFAULT_CONFIG.tickMs,
    sessionTimeoutMs: Number.isInteger(value.sessionTimeoutMs) ? value.sessionTimeoutMs : DEFAULT_CONFIG.sessionTimeoutMs,
    maxReplyPrompts: Number.isInteger(value.maxReplyPrompts) ? value.maxReplyPrompts : DEFAULT_CONFIG.maxReplyPrompts,
    maxReplyEvents: Number.isInteger(value.maxReplyEvents) ? value.maxReplyEvents : DEFAULT_CONFIG.maxReplyEvents,
    dailyMax: Number.isInteger(value.dailyMax) ? value.dailyMax : DEFAULT_CONFIG.dailyMax,
    browseMs: Number.isInteger(value.browseMs) ? value.browseMs : DEFAULT_CONFIG.browseMs,
    autonomousRepliesPerDay: Number.isInteger(value.autonomousRepliesPerDay) ? value.autonomousRepliesPerDay : DEFAULT_CONFIG.autonomousRepliesPerDay,
    autonomousReplyGapMs: Number.isInteger(value.autonomousReplyGapMs) ? value.autonomousReplyGapMs : DEFAULT_CONFIG.autonomousReplyGapMs,
    memoryExtractMs: Number.isInteger(value.memoryExtractMs) ? value.memoryExtractMs : DEFAULT_CONFIG.memoryExtractMs,
    memoryExtractUsers: Number.isInteger(value.memoryExtractUsers) ? value.memoryExtractUsers : DEFAULT_CONFIG.memoryExtractUsers,
    forgetMs: Number.isInteger(value.forgetMs) ? value.forgetMs : DEFAULT_CONFIG.forgetMs,
    maxActiveMemories: Number.isInteger(value.maxActiveMemories) ? value.maxActiveMemories : DEFAULT_CONFIG.maxActiveMemories,
    diaryMs: Number.isInteger(value.diaryMs) ? value.diaryMs : DEFAULT_CONFIG.diaryMs,
    diaryScope: value.diaryScope === 'public' ? 'public' : 'private',
    memeLearnMs: Number.isInteger(value.memeLearnMs) ? value.memeLearnMs : DEFAULT_CONFIG.memeLearnMs,
    lifeLoopEnabled: value.lifeLoopEnabled === true,
    lifeWatchDeep: value.lifeWatchDeep !== false,
    lifeDriveWakeEnabled: value.lifeDriveWakeEnabled !== false,
    lifeNightQuiet: value.lifeNightQuiet !== false,
    lifeHeartbeatMs: Number.isInteger(value.lifeHeartbeatMs) ? value.lifeHeartbeatMs : DEFAULT_CONFIG.lifeHeartbeatMs,
    lifeMaxToolCalls: Number.isInteger(value.lifeMaxToolCalls) ? value.lifeMaxToolCalls : DEFAULT_CONFIG.lifeMaxToolCalls,
    lifeSkipChance: Number.isFinite(Number(value.lifeSkipChance)) ? Math.max(0, Math.min(0.5, Number(value.lifeSkipChance))) : DEFAULT_CONFIG.lifeSkipChance,
    lifeMediaKeepDays: Number.isInteger(value.lifeMediaKeepDays) ? Math.max(1, Math.min(90, value.lifeMediaKeepDays)) : DEFAULT_CONFIG.lifeMediaKeepDays,
    dmReplyDailyMax: Number.isInteger(value.dmReplyDailyMax) ? value.dmReplyDailyMax : DEFAULT_CONFIG.dmReplyDailyMax,
    dmReplyDailyMaxPerUser: Number.isInteger(value.dmReplyDailyMaxPerUser) ? value.dmReplyDailyMaxPerUser : DEFAULT_CONFIG.dmReplyDailyMaxPerUser,
    maxDmAgeMs: Number.isInteger(value.maxDmAgeMs) ? value.maxDmAgeMs : DEFAULT_CONFIG.maxDmAgeMs,
    maxCommentAgeMs: Number.isInteger(value.maxCommentAgeMs) ? value.maxCommentAgeMs : DEFAULT_CONFIG.maxCommentAgeMs,
    maxMentionAgeMs: Number.isInteger(value.maxMentionAgeMs) ? value.maxMentionAgeMs : DEFAULT_CONFIG.maxMentionAgeMs,
    shareDailyMax: Number.isInteger(value.shareDailyMax) ? value.shareDailyMax : DEFAULT_CONFIG.shareDailyMax,
    shareGapMs: Number.isInteger(value.shareGapMs) ? value.shareGapMs : DEFAULT_CONFIG.shareGapMs,
    shareChannel: ['dm', 'comment', 'both'].includes(value.shareChannel) ? value.shareChannel : DEFAULT_CONFIG.shareChannel,
    sessionId: ['her', 'bili-whale', 'xiaojingyu-yuexi', 'xiaojingyu-yuexi-v2', 'xiaojingyu-yuexi-v3'].includes(value.sessionId) || !value.sessionId ? DEFAULT_CONFIG.sessionId : String(value.sessionId),
    legacySessionId: String(value.legacySessionId || DEFAULT_CONFIG.legacySessionId),
    userSessionPrefix: String(value.userSessionPrefix || DEFAULT_CONFIG.userSessionPrefix),
    ownerChatSessionId: String(value.ownerChatSessionId || DEFAULT_CONFIG.ownerChatSessionId),
    watchSessionId: String(value.watchSessionId || DEFAULT_CONFIG.watchSessionId),
    ownerWorkspaceTitle: String(value.ownerWorkspaceTitle || DEFAULT_CONFIG.ownerWorkspaceTitle),
    commentWorkspaceTitle: String(value.commentWorkspaceTitle || DEFAULT_CONFIG.commentWorkspaceTitle),
    commentSessionCwd: String(value.commentSessionCwd || DEFAULT_CONFIG.commentSessionCwd),
    sessionMode: value.sessionMode === 'legacy' ? 'legacy' : DEFAULT_CONFIG.sessionMode,
    agentPreset: String(value.agentPreset || DEFAULT_CONFIG.agentPreset),
    modelProvider: String(value.modelProvider || DEFAULT_CONFIG.modelProvider),
    model: String(value.model || DEFAULT_CONFIG.model),
    sessionCwd: String(value.sessionCwd || DEFAULT_CONFIG.sessionCwd),
    siliconflowApiKey: String(value.siliconflowApiKey || process.env.SILICONFLOW_API_KEY || '')
  }
}
