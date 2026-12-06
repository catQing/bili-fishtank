import { BiliError, newRequestId, signWbi } from '@fishtank/shared'
import { requestWithRequestId } from './read-utils.js'
import { assertAllowedValue, assertBvid, requirePositiveId } from '../validate.js'

const COMMENT_TYPES = new Set([1, 11, 17])
const MAX_MESSAGE_LENGTH = 1000
const HOME_REFERER = 'https://www.bilibili.com/'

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
  assertMode({ dry, go })
  const normalized = normalizeCommentInput({ oid, bvid, message, root, parent, type })
  const csrf = requireCsrf(cookie)
  const body = {
    type: String(type),
    oid: normalized.oid,
    message: normalized.message,
    plat: '1',
    csrf
  }
  if (normalized.root !== undefined) body.root = normalized.root
  if (normalized.parent !== undefined) body.parent = normalized.parent

  const requestId = newRequestId()
  if (dry) {
    return {
      ok: true,
      code: 0,
      message: 'dry-run',
      requestId,
      data: { dry: true, body: { ...body, csrf: '***' } }
    }
  }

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

  const signed = signWbi(body, nav.data.wbi_img)
  const payload = await requestWithRequestId({
    url: 'https://api.bilibili.com/x/v2/reply/add',
    method: 'POST',
    params: { w_rid: signed.w_rid, wts: signed.wts },
    form: body,
    cookie,
    referer: bvid ? `https://www.bilibili.com/video/${bvid}/` : HOME_REFERER,
    fetchImpl
  }, requestId)

  if (payload?.code !== 0) {
    const error = new BiliError('COMMENT_FAILED', `评论发送失败：${payload?.code ?? 'null'} ${payload?.message ?? ''}`, {
      details: { code: payload?.code ?? null, message: payload?.message ?? null }
    })
    error.requestId = requestId
    throw error
  }

  const rpid = payload?.data?.rpid
  if (rpid === undefined || rpid === null || rpid === '') {
    const error = new BiliError('UNCONFIRMED', '评论发送返回成功但缺少 rpid')
    error.requestId = requestId
    throw error
  }
  return { ok: true, code: 0, message: 'OK', requestId, data: { rpid: String(rpid) } }
}
