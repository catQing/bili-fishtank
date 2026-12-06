import { readJson } from './store/json-store.js'
import { paths } from './paths.js'

export const DEFAULT_CONFIG = {
  sessionId: 'her',
  ownerUid: '',
  watchBvids: [],
  dmEnabled: true,
  dmSessions: 5,
  ingestMs: 120000,
  tickMs: 600000,
  dailyMax: 1,
  proactive: true,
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
    dailyMax: Number.isInteger(value.dailyMax) ? value.dailyMax : DEFAULT_CONFIG.dailyMax
  }
}
