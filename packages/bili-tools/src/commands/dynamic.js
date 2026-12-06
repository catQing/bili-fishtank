import { BiliError, newRequestId } from '@fishtank/shared'
import { requestWithRequestId } from './read-utils.js'

const MAX_TEXT_LENGTH = 300
const CREATE_URL = 'https://api.vc.bilibili.com/dynamic_svr/v1/dynamic_svr/create'
const REFERER = 'https://t.bilibili.com/'

function assertMode({ dry, go }) {
  if (Boolean(dry) === Boolean(go)) {
    throw new BiliError('BAD_ARGUMENTS', 'dry 与 go 必须且只能指定一个', { details: { field: 'dry' } })
  }
}

function requireCsrf(cookie) {
  if (typeof cookie === 'string') {
    for (const part of cookie.split(';')) {
      const separator = part.indexOf('=')
      if (separator <= 0) continue
      if (part.slice(0, separator).trim() === 'bili_jct') {
        const value = part.slice(separator + 1).trim()
        if (value) return value
      }
    }
  }
  throw new BiliError('BAD_CREDENTIALS', '凭据缺少 bili_jct')
}

export async function postDynamic({ text, dry, go, cookie, fetchImpl = fetch } = {}) {
  assertMode({ dry, go })
  if (typeof text !== 'string' || text.trim() === '') {
    throw new BiliError('BAD_ARGUMENTS', 'text 不能为空', { details: { field: 'text' } })
  }
  if (text.length > MAX_TEXT_LENGTH) {
    throw new BiliError('BAD_ARGUMENTS', `text 不能超过 ${MAX_TEXT_LENGTH} 个字符`, {
      details: { field: 'text' }
    })
  }
  const csrf = requireCsrf(cookie)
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

  const requestId = newRequestId()
  if (dry) {
    return {
      ok: true,
      code: 0,
      message: 'dry-run',
      requestId,
      data: { dry: true, body: { ...body, csrf_token: '***', csrf: '***' } }
    }
  }

  const payload = await requestWithRequestId({
    url: CREATE_URL,
    method: 'POST',
    form: body,
    cookie,
    referer: REFERER,
    fetchImpl
  }, requestId)

  if (payload?.code !== 0) {
    const error = new BiliError('DYNAMIC_FAILED', `动态发送失败：${payload?.code ?? 'null'} ${payload?.message ?? ''}`, {
      details: { code: payload?.code ?? null, message: payload?.message ?? null }
    })
    error.requestId = requestId
    throw error
  }

  const data = payload?.data ?? {}
  const rawId = [data.dynamic_id_str, data.dynamic_id].find(
    (value) => value !== undefined && value !== null && String(value).trim() !== ''
  )
  if (rawId === undefined) {
    const error = new BiliError('UNCONFIRMED', '动态发送返回成功但缺少 dynamic_id')
    error.requestId = requestId
    throw error
  }
  return { ok: true, code: 0, message: 'OK', requestId, data: { dynamicId: String(rawId) } }
}
