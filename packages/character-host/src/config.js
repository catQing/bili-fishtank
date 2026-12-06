import { readJson } from './store/json-store.js'
import { paths } from './paths.js'

export const DEFAULT_CONFIG = {
  sessionId: 'her',
  selfUid: '',
  ownerUid: '',
  watchBvids: [],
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
