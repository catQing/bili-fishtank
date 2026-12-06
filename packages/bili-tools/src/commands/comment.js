import { BiliError, newRequestId } from '@fishtank/shared'
import { requestJson } from '../http-client.js'
import { requestWithRequestId } from './read-utils.js'
import { assertWriteMode, requireCsrf, requestWrite } from './write-utils.js'
import { assertAllowedValue, assertBvid, requirePositiveId } from '../validate.js'

const COMMENT_TYPES = new Set([1, 11, 17])
const MAX_MESSAGE_LENGTH = 1000
const HOME_REFERER = 'https://www.bilibili.com/'

function normalizeCommentInput({ oid, bvid, message, root, parent, type }) {
  const normalizedOid = requirePositiveId(oid, 'oid')
  assertAllowedValue(type, 'type', COMMENT_TYPES)
  assertBvid(bvid)
  if (typeof message !== 'string' || message.trim() === '') {
    throw new BiliError('BAD_ARGUMENTS', 'message 不能为空', { details: { field: 'message' } })
  }
  if (message.length > MAX_MESSAGE_LENGTH) {
    throw new BiliError('BAD_ARGUMENTS', `message 不能超过 ${MAX_MESSAGE_LENGTH} 个字符`, {
      details: { field: 'message' }
    })
  }
  const normalized = { oid: normalizedOid, message }
  if (root !== undefined && root !== null) normalized.root = requirePositiveId(root, 'root')
  if (parent !== undefined && parent !== null) normalized.parent = requirePositiveId(parent, 'parent')
  return normalized
}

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

export async function postComment({
  oid,
  bvid,
  message,
  root,
  parent,
  type = 1,
  dry,
  go,
  cookie,
  fetchImpl = fetch
} = {}) {
  const requestId = newRequestId()
  let normalized
  let csrf
  try {
    assertWriteMode(dry, go)
    normalized = normalizeCommentInput({ oid, bvid, message, root, parent, type })
    csrf = requireCsrf(cookie)
  } catch (error) {
    if (error && typeof error === 'object' && !error.requestId) error.requestId = requestId
    throw error
  }
  const body = {
    type: String(type),
    oid: normalized.oid,
    message: normalized.message,
    plat: '1',
    csrf
  }
  if (normalized.root !== undefined) body.root = normalized.root
  if (normalized.parent !== undefined) body.parent = normalized.parent

  if (dry) {
    return {
      ok: true,
      code: 0,
      message: 'dry-run',
      requestId,
      data: { dry: true, body: { ...body, csrf: '***' } }
    }
  }

  // reply/add 的文档不要求 WBI 签名；nav 仅用于确认登录状态。
  const nav = await requestWithRequestId({
    url: 'https://api.bilibili.com/x/web-interface/nav',
    cookie,
    fetchImpl
  }, requestId)
  if (nav?.code !== 0 || !nav.data?.isLogin) {
    const error = new BiliError('NOT_LOGGED_IN', `未登录：code=${nav?.code ?? 'null'} ${nav?.message ?? ''}`)
    error.requestId = requestId
    throw error
  }

  const payload = await requestWrite(requestJson({
    url: 'https://api.bilibili.com/x/v2/reply/add',
    method: 'POST',
    form: body,
    cookie,
    referer: bvid ? `https://www.bilibili.com/video/${bvid}/` : HOME_REFERER,
    fetchImpl
  }), requestId)

  if (payload?.code !== 0) {
    const error = new BiliError('COMMENT_FAILED', `评论发送失败：${payload?.code ?? 'null'} ${payload?.message ?? ''}`, {
      details: { code: payload?.code ?? null, message: payload?.message ?? null }
    })
    error.requestId = requestId
    throw error
  }

  const rpid = receiptId(payload?.data, 'rpid_str', 'rpid')
  if (rpid === null) {
    const error = new BiliError('UNCONFIRMED', '评论发送返回成功但回执 rpid 缺失或非法')
    error.requestId = requestId
    throw error
  }
  return { ok: true, code: 0, message: 'OK', requestId, data: { rpid } }
}
