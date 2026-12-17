import { BiliError, newRequestId, signWbi } from '@fishtank/shared'
import { requestJson, UA } from '../http-client.js'
import { assertWriteMode, requireCsrf, requestWrite } from './write-utils.js'
import { requirePositiveId } from '../validate.js'

const MAX_TEXT_LENGTH = 300
const CREATE_URL = 'https://api.bilibili.com/x/dynamic/feed/create/dyn'
const NAV_URL = 'https://api.bilibili.com/x/web-interface/nav'
const REFERER = 'https://t.bilibili.com/'

// 回执 ID 优先字符串字段；数字必须是安全整数，避免已舍弃的 19 位 ID 被当成有效回执。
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

async function signedQuery({ cookie, csrf, fetchImpl }) {
  try {
    const nav = await requestJson({ url: NAV_URL, cookie, fetchImpl })
    const images = nav?.data?.wbi_img
    if (images?.img_url && images?.sub_url) {
      const signed = signWbi({ csrf }, images)
      return signed.query
    }
  } catch {}
  return `csrf=${encodeURIComponent(csrf)}`
}

export async function postDynamic({ text, atMid, atName, dry, go, cookie, fetchImpl = fetch } = {}) {
  const requestId = newRequestId()
  let csrf
  let payloadBody
  try {
    assertWriteMode(dry, go)
    if (typeof text !== 'string') {
      throw new BiliError('BAD_ARGUMENTS', 'text 必须是字符串', { details: { field: 'text' } })
    }
    const trimmed = text.trim()
    const hasAt = atMid !== undefined && atMid !== null && String(atMid).trim() !== ''
    if (trimmed === '' && !hasAt) {
      throw new BiliError('BAD_ARGUMENTS', 'text 不能为空', { details: { field: 'text' } })
    }
    if (text.length > MAX_TEXT_LENGTH) {
      throw new BiliError('BAD_ARGUMENTS', `text 不能超过 ${MAX_TEXT_LENGTH} 个字符`, {
        details: { field: 'text' }
      })
    }
    let at = null
    if (hasAt) {
      const mid = requirePositiveId(atMid, 'atMid')
      const name = String(atName ?? '').trim()
      if (name === '') {
        throw new BiliError('BAD_ARGUMENTS', 'atName 不能为空', { details: { field: 'atName' } })
      }
      at = { mid, name }
    }
    csrf = requireCsrf(cookie)
    // 2026-12-17：改用 x/dynamic/feed/create/dyn 的结构化 content.contents；
    // @ 提及必须是独立节点 { raw_text: "@昵称 ", type: 2, biz_id: mid }（不是纯文本）。
    const contents = []
    if (trimmed !== '') {
      contents.push({ raw_text: at && !/\s$/.test(text) ? `${text}\n` : text, type: 1, biz_id: '' })
    }
    if (at) contents.push({ raw_text: `@${at.name} `, type: 2, biz_id: at.mid })
    payloadBody = {
      dyn_req: {
        content: { contents },
        scene: 1,
        meta: { app_meta: { from: 'create.dynamic.web', mobi_app: 'web' } }
      }
    }
  } catch (error) {
    if (error && typeof error === 'object' && !error.requestId) error.requestId = requestId
    throw error
  }

  if (dry) {
    return {
      ok: true,
      code: 0,
      message: 'dry-run',
      requestId,
      data: { dry: true, body: payloadBody }
    }
  }

  const query = await signedQuery({ cookie, csrf, fetchImpl })
  const payload = await requestWrite(requestJson({
    url: `${CREATE_URL}?${query}`,
    method: 'POST',
    json: payloadBody,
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

  const dynamicId = receiptId(payload?.data, 'dyn_id_str', 'dyn_id')
  if (dynamicId === null) {
    const error = new BiliError('UNCONFIRMED', '动态发送返回成功但回执 dynamic_id 缺失或非法')
    error.requestId = requestId
    throw error
  }
  return { ok: true, code: 0, message: 'OK', requestId, data: { dynamicId } }
}

const DELETE_URL = 'https://api.vc.bilibili.com/dynamic_svr/v1/dynamic_svr/rm_dynamic'

// 2026-12-17：删自己的动态。接口要 multipart/form-data（dynamic_id/csrf/csrf_token），
// 用 urlencoded 会得到 4126143 请求数据错误。
export async function removeDynamic({ dynamicId, dry, go, cookie, fetchImpl = fetch } = {}) {
  const requestId = newRequestId()
  let csrf
  let id
  try {
    assertWriteMode(dry, go)
    id = requirePositiveId(dynamicId, 'id')
    csrf = requireCsrf(cookie)
  } catch (error) {
    if (error && typeof error === 'object' && !error.requestId) error.requestId = requestId
    throw error
  }

  if (dry) {
    return {
      ok: true,
      code: 0,
      message: 'dry-run',
      requestId,
      data: { dry: true, action: 'rm', dynamicId: id }
    }
  }

  const form = new FormData()
  form.append('dynamic_id', id)
  form.append('csrf', csrf)
  form.append('csrf_token', csrf)
  const payload = await requestWrite((async () => {
    let response
    try {
      response = await fetchImpl(DELETE_URL, {
        method: 'POST',
        headers: { 'user-agent': UA, referer: REFERER, cookie },
        body: form,
        signal: AbortSignal.timeout(20000)
      })
    } catch (error) {
      throw new BiliError('NETWORK', '请求失败（网络异常或超时）', { retryable: true, cause: error })
    }
    if (response.status === 412 || response.status === 429) {
      throw new BiliError('RISK_CONTROL', `HTTP ${response.status}`, { retryable: true })
    }
    let text
    try {
      text = await response.text()
    } catch (error) {
      throw new BiliError('NETWORK', '读取响应失败', { retryable: true, cause: error })
    }
    if (!response.ok) {
      throw new BiliError('HTTP_ERROR', `HTTP ${response.status}`, { retryable: response.status >= 500 })
    }
    try {
      return JSON.parse(text)
    } catch (error) {
      throw new BiliError('NON_JSON', `HTTP ${response.status} 非 JSON`, { retryable: false, cause: error })
    }
  })(), requestId)

  if (payload?.code === 500404) {
    return { ok: true, code: 0, message: 'already-deleted', requestId, data: { dynamicId: id, alreadyDeleted: true } }
  }
  if (payload?.code !== 0) {
    const error = new BiliError('DYNAMIC_DELETE_FAILED', `删除动态失败：${payload?.code ?? 'null'} ${payload?.message ?? ''}`, {
      details: { code: payload?.code ?? null, message: payload?.message ?? null }
    })
    error.requestId = requestId
    throw error
  }
  return { ok: true, code: 0, message: 'OK', requestId, data: { dynamicId: id } }
}
