import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { BiliError } from '@fishtank/shared'

export const CRED_PATH = process.env.BILI_CRED_PATH
  || path.join(os.homedir(), '.bili-ai', 'credentials.json')

const hasValue = (value) => String(value ?? '').trim().length > 0

function assertCredentialFields(cred) {
  if (!cred || typeof cred !== 'object' || Array.isArray(cred)
    || !hasValue(cred.sessdata) || !hasValue(cred.bili_jct)) {
    throw new BiliError('BAD_CREDENTIALS', '凭据无效：sessdata 和 bili_jct 不能为空')
  }
}

export function readCredentials(file = CRED_PATH) {
  let text
  try {
    text = fs.readFileSync(file, 'utf8').replace(/^﻿/, '')
  } catch (error) {
    const message = error.code === 'ENOENT' ? '凭据文件不存在' : '凭据文件无法读取'
    throw new BiliError('NO_CREDENTIALS', message, { cause: error })
  }
  let raw
  try {
    raw = JSON.parse(text)
  } catch (error) {
    throw new BiliError('NO_CREDENTIALS', '凭据文件无法解析', { cause: error })
  }
  if (!raw || typeof raw !== 'object' || !hasValue(raw.sessdata) || !hasValue(raw.bili_jct)) {
    throw new BiliError('NO_CREDENTIALS', '凭据缺少 sessdata 或 bili_jct')
  }
  return {
    sessdata: String(raw.sessdata).trim(),
    bili_jct: String(raw.bili_jct).trim(),
    buvid3: String(raw.buvid3 ?? '').trim(),
    dede_user_id: String(raw.dede_user_id ?? raw.DedeUserID ?? '').trim()
  }
}

export function writeCredentials(cred, file = CRED_PATH) {
  assertCredentialFields(cred)
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, JSON.stringify(cred, null, 2), { mode: 0o600 })
}

export function cookieHeader(cred) {
  assertCredentialFields(cred)
  return [
    `SESSDATA=${cred.sessdata}`,
    `bili_jct=${cred.bili_jct}`,
    cred.buvid3 ? `buvid3=${cred.buvid3}` : '',
    cred.dede_user_id ? `DedeUserID=${cred.dede_user_id}` : ''
  ].filter(Boolean).join('; ')
}
