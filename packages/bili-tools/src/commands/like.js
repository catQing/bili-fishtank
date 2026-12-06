import { BiliError, newRequestId } from '@fishtank/shared'
import { requestJson } from '../http-client.js'
import { requestWithRequestId } from './read-utils.js'
import { assertOptionalBoolean, assertWriteMode, requireCsrf, requestWrite } from './write-utils.js'
import { assertBvid } from '../validate.js'

const CHECK_URL = 'https://api.bilibili.com/x/web-interface/archive/has/like'
const LIKE_URL = 'https://api.bilibili.com/x/web-interface/archive/like'

export async function decideLike({ bvid, check, dry, go, like = true, cookie, fetchImpl = fetch } = {}) {
  const requestId = newRequestId()
  let csrf
  try {
    assertBvid(bvid)
    if (bvid === undefined || bvid === null) {
      throw new BiliError('BAD_ARGUMENTS', 'bvid 不能为空', { details: { field: 'bvid' } })
    }
    assertOptionalBoolean(check, 'check')
    assertOptionalBoolean(like, 'like')
    if (check === true && (dry !== undefined || go !== undefined)) {
      throw new BiliError('BAD_ARGUMENTS', 'check 与 dry/go 不能同时指定', {
        details: { field: 'check' }
      })
    }
    if (!check) {
      assertWriteMode(dry, go)
      csrf = requireCsrf(cookie)
    }
  } catch (error) {
    if (error && typeof error === 'object' && !error.requestId) error.requestId = requestId
    throw error
  }

  if (check) {
    const payload = await requestWithRequestId({
      url: CHECK_URL,
      params: { bvid },
      cookie,
      fetchImpl
    }, requestId)
    if (payload?.code !== 0) {
      const error = new BiliError('LIKE_CHECK_FAILED', `点赞状态读取失败：${payload?.code ?? 'null'} ${payload?.message ?? ''}`, {
        details: { code: payload?.code ?? null, message: payload?.message ?? null }
      })
      error.requestId = requestId
      throw error
    }
    return {
      ok: true,
      code: 0,
      message: 'OK',
      requestId,
      data: { liked: Number(payload?.data) === 1 }
    }
  }

  const form = { bvid, like: like ? 1 : 2, csrf }

  if (dry) {
    return {
      ok: true,
      code: 0,
      message: 'dry-run',
      requestId,
      data: { dry: true, form: { ...form, csrf: '***' } }
    }
  }

  const payload = await requestWrite(requestJson({
    url: LIKE_URL,
    method: 'POST',
    form,
    cookie,
    fetchImpl
  }), requestId)

  if (payload?.code !== 0) {
    const error = new BiliError('LIKE_FAILED', `点赞失败：${payload?.code ?? 'null'} ${payload?.message ?? ''}`, {
      details: { code: payload?.code ?? null, message: payload?.message ?? null }
    })
    error.requestId = requestId
    throw error
  }

  return { ok: true, code: 0, message: 'OK', requestId, data: { liked: like } }
}
