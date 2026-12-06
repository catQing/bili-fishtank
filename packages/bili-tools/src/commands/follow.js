import { BiliError, newRequestId } from '@fishtank/shared'
import { requestJson } from '../http-client.js'
import { assertOptionalBoolean, assertWriteMode, requireCsrf, requestWrite } from './write-utils.js'
import { requirePositiveId } from '../validate.js'

const MODIFY_URL = 'https://api.bilibili.com/x/relation/modify'

export async function modifyFollow({ fid, follow = true, dry, go, cookie, fetchImpl = fetch } = {}) {
  const requestId = newRequestId()
  let normalizedFid
  let csrf
  try {
    assertWriteMode(dry, go)
    assertOptionalBoolean(follow, 'follow')
    normalizedFid = requirePositiveId(fid, 'fid')
    csrf = requireCsrf(cookie)
  } catch (error) {
    if (error && typeof error === 'object' && !error.requestId) error.requestId = requestId
    throw error
  }

  const form = { fid: normalizedFid, act: follow ? 1 : 2, re_src: 11, csrf }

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
    url: MODIFY_URL,
    method: 'POST',
    form,
    cookie,
    fetchImpl
  }), requestId)

  if (payload?.code !== 0) {
    const error = new BiliError('FOLLOW_FAILED', `关注操作失败：${payload?.code ?? 'null'} ${payload?.message ?? ''}`, {
      details: { code: payload?.code ?? null, message: payload?.message ?? null }
    })
    error.requestId = requestId
    throw error
  }

  return { ok: true, code: 0, message: 'OK', requestId, data: { following: follow } }
}
