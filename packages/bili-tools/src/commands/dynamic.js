import { BiliError, newRequestId } from '@fishtank/shared'
import { requestJson } from '../http-client.js'
import { assertWriteMode, requireCsrf, requestWrite } from './write-utils.js'
import { requirePositiveId } from '../validate.js'

const MAX_TEXT_LENGTH = 300
const CREATE_URL = 'https://api.vc.bilibili.com/dynamic_svr/v1/dynamic_svr/create'
const REFERER = 'https://t.bilibili.com/'

// 回执 ID 优先字符串字段；数字必须是安全整数，避免已舍入的 19 位 ID 被当成有效回执。
function receiptId(data, primaryKey, fallbackKey) {
  const raw = [data?.[primaryKey], data?.[fallbackKey]].find(
    (value) => value !== undefined && value !== null && String(value).trim() !== ''
  )
  if (raw === undefined) return null
  try {
    return requirePositiveId(raw, primaryKey)
  } catch {
    return null
  }
}

export async function postDynamic({ text, dry, go, cookie, fetchImpl = fetch } = {}) {
  const requestId = newRequestId()
  let csrf
  try {
    assertWriteMode(dry, go)
    if (typeof text !== 'string' || text.trim() === '') {
      throw new BiliError('BAD_ARGUMENTS', 'text 不能为空', { details: { field: 'text' } })
    }
    if (text.length > MAX_TEXT_LENGTH) {
      throw new BiliError('BAD_ARGUMENTS', `text 不能超过 ${MAX_TEXT_LENGTH} 个字符`, {
        details: { field: 'text' }
      })
    }
    csrf = requireCsrf(cookie)
  } catch (error) {
    if (error && typeof error === 'object' && !error.requestId) error.requestId = requestId
    throw error
  }
  const body = {
    dynamic_id: 0,
    type: 4,
    rid: 0,
    content: text,
    up_choose_comment: 0,
    up_close_comment: 0,
    csrf_token: csrf,
    csrf
  }

  if (dry) {
    return {
      ok: true,
      code: 0,
      message: 'dry-run',
      requestId,
      data: { dry: true, body: { ...body, csrf_token: '***', csrf: '***' } }
    }
  }

  const payload = await requestWrite(requestJson({
    url: CREATE_URL,
    method: 'POST',
    form: body,
    cookie,
    referer: REFERER,
    fetchImpl
  }), requestId)

  if (payload?.code !== 0) {
    const error = new BiliError('DYNAMIC_FAILED', `动态发送失败：${payload?.code ?? 'null'} ${payload?.message ?? ''}`, {
      details: { code: payload?.code ?? null, message: payload?.message ?? null }
    })
    error.requestId = requestId
    throw error
  }

  const dynamicId = receiptId(payload?.data, 'dynamic_id_str', 'dynamic_id')
  if (dynamicId === null) {
    const error = new BiliError('UNCONFIRMED', '动态发送返回成功但回执 dynamic_id 缺失或非法')
    error.requestId = requestId
    throw error
  }
  return { ok: true, code: 0, message: 'OK', requestId, data: { dynamicId } }
}
