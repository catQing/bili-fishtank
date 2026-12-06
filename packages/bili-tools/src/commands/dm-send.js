import crypto from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { BiliError, newRequestId } from '@fishtank/shared'
import { requestJson } from '../http-client.js'
import { assertWriteMode, requireCsrf, requestWrite } from './write-utils.js'
import { requirePositiveId } from '../validate.js'

const SEND_URL = 'https://api.vc.bilibili.com/web_im/v1/web_im/send_msg'
const MAX_MESSAGE_LENGTH = 300

function cookieValue(cookie, name) {
  if (typeof cookie !== 'string') return ''
  for (const part of cookie.split(';')) {
    const separator = part.indexOf('=')
    if (separator > 0 && part.slice(0, separator).trim() === name) {
      return part.slice(separator + 1).trim()
    }
  }
  return ''
}

function stableDevId() {
  const dir = process.env.BILI_CRED_PATH
    ? path.dirname(process.env.BILI_CRED_PATH)
    : path.join(os.homedir(), '.bili-ai')
  const file = path.join(dir, 'dev_id')
  try {
    const value = fs.readFileSync(file, 'utf8').trim()
    if (/^WEB-[0-9A-F-]{20,}$/i.test(value)) return value
  } catch {}
  const value = `WEB-${crypto.randomUUID().toUpperCase()}`
  try {
    fs.mkdirSync(dir, { recursive: true })
    fs.writeFileSync(file, `${value}\n`, { mode: 0o600 })
  } catch (error) {
    throw new BiliError('BAD_CREDENTIALS', '无法保存私信设备 ID', { cause: error })
  }
  return value
}

export async function sendDm({ toUid, message, dry, go, cookie, fetchImpl = fetch } = {}) {
  const requestId = newRequestId()
  let csrf
  let receiver
  let sender
  try {
    assertWriteMode(dry, go)
    receiver = requirePositiveId(toUid, 'toUid')
    sender = requirePositiveId(cookieValue(cookie, 'DedeUserID'), 'senderUid')
    if (typeof message !== 'string' || message.trim() === '') {
      throw new BiliError('BAD_ARGUMENTS', 'message 不能为空', { details: { field: 'message' } })
    }
    if (message.length > MAX_MESSAGE_LENGTH) {
      throw new BiliError('BAD_ARGUMENTS', `message 不能超过 ${MAX_MESSAGE_LENGTH} 个字符`, { details: { field: 'message' } })
    }
    csrf = requireCsrf(cookie)
  } catch (error) {
    if (error && typeof error === 'object' && !error.requestId) error.requestId = requestId
    throw error
  }

  const body = {
    'msg[sender_uid]': sender,
    'msg[receiver_id]': receiver,
    'msg[receiver_type]': '1',
    'msg[msg_type]': '1',
    'msg[msg_status]': '0',
    'msg[timestamp]': String(Math.floor(Date.now() / 1000)),
    'msg[dev_id]': stableDevId(),
    'msg[content]': JSON.stringify({ content: message }),
    csrf
  }

  if (dry) {
    return {
      ok: true,
      code: 0,
      message: 'dry-run',
      requestId,
      data: { dry: true, toUid: receiver, body: { ...body, csrf: '***' } }
    }
  }

  const payload = await requestWrite(requestJson({
    url: SEND_URL,
    method: 'POST',
    form: body,
    cookie,
    referer: 'https://message.bilibili.com/',
    fetchImpl
  }), requestId)

  if (payload?.code !== 0) {
    const error = new BiliError('DM_FAILED', `私信发送失败：${payload?.code ?? 'null'} ${payload?.message ?? ''}`, {
      details: { code: payload?.code ?? null, message: payload?.message ?? null }
    })
    error.requestId = requestId
    throw error
  }
  const msgKey = payload?.data?.msg_key_str ?? payload?.data?.msg_key ?? null
  return {
    ok: true,
    code: 0,
    message: 'OK',
    requestId,
    data: { msgKey: msgKey === null ? null : String(msgKey) }
  }
}
