import { BiliError, newRequestId } from '@fishtank/shared'
import { requestJson } from '../http-client.js'
import { assertOptionalBoolean, assertWriteMode, requireCsrf, requestWrite } from './write-utils.js'
import { requirePositiveId } from '../validate.js'

const DEAL_URL = 'https://api.bilibili.com/x/v3/fav/resource/deal'

export async function dealFavorite({ aid, mediaId, add = true, dry, go, cookie, fetchImpl = fetch } = {}) {
  const requestId = newRequestId()
  let normalizedAid
  let normalizedMediaId
  let csrf
  try {
    assertWriteMode(dry, go)
    assertOptionalBoolean(add, 'add')
    normalizedAid = requirePositiveId(aid, 'aid')
    normalizedMediaId = requirePositiveId(mediaId, 'mediaId')
    csrf = requireCsrf(cookie)
  } catch (error) {
    if (error && typeof error === 'object' && !error.requestId) error.requestId = requestId
    throw error
  }

  const form = { rid: normalizedAid, type: 2, csrf, platform: 'web' }
  if (add) form.add_media_ids = normalizedMediaId
  else form.del_media_ids = normalizedMediaId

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
    url: DEAL_URL,
    method: 'POST',
    form,
    cookie,
    fetchImpl
  }), requestId)

  if (payload?.code !== 0) {
    const error = new BiliError('FAVORITE_FAILED', `收藏操作失败：${payload?.code ?? 'null'} ${payload?.message ?? ''}`, {
      details: { code: payload?.code ?? null, message: payload?.message ?? null }
    })
    error.requestId = requestId
    throw error
  }

  return { ok: true, code: 0, message: 'OK', requestId, data: { added: add } }
}
