import { BiliError, newRequestId, signWbi } from '@fishtank/shared'
import { requestJson } from '../http-client.js'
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
