import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { BiliError } from '@fishtank/shared'

export const CRED_PATH = process.env.BILI_CRED_PATH
  || path.join(os.homedir(), '.bili-ai', 'credentials.json')

export function readCredentials(file = CRED_PATH) {
  try {
    const raw = JSON.parse(fs.readFileSync(file, 'utf8'))
    if (!raw.sessdata || !raw.bili_jct) throw new Error('missing sessdata or bili_jct')
    return {
      sessdata: String(raw.sessdata).trim(),
      bili_jct: String(raw.bili_jct).trim(),
      buvid3: String(raw.buvid3 ?? '').trim(),
      dede_user_id: String(raw.dede_user_id ?? raw.DedeUserID ?? '').trim()
    }
  } catch (error) {
    throw new BiliError('NO_CREDENTIALS', `凭据不可用：${error.message}`, { cause: error })
  }
}

export function writeCredentials(cred, file = CRED_PATH) {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, JSON.stringify(cred, null, 2), { mode: 0o600 })
}

export function cookieHeader(cred) {
  return [
    `SESSDATA=${cred.sessdata}`,
    `bili_jct=${cred.bili_jct}`,
    cred.buvid3 ? `buvid3=${cred.buvid3}` : '',
    cred.dede_user_id ? `DedeUserID=${cred.dede_user_id}` : ''
  ].filter(Boolean).join('; ')
}
