import { BiliError } from '@fishtank/shared'

// 可选布尔参数：undefined 表示未指定，其余非 boolean 一律视为调用方传错。
export function assertOptionalBoolean(value, field) {
  if (value !== undefined && typeof value !== 'boolean') {
    throw new BiliError('BAD_ARGUMENTS', `${field} 必须是布尔值`, { details: { field } })
  }
  return value
}

export function assertWriteMode(dry, go) {
  const valid = (value) => value === undefined || typeof value === 'boolean'
  if (!valid(dry) || !valid(go)) {
    throw new BiliError('BAD_ARGUMENTS', 'dry 与 go 必须是布尔值')
  }
  if ((dry === true) === (go === true)) {
    throw new BiliError('BAD_ARGUMENTS', 'dry 与 go 必须且只能指定一个', { details: { field: 'dry' } })
  }
}

export function requireCsrf(cookie) {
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
  throw new BiliError('BAD_CREDENTIALS', '凭据缺少 bili_jct', { details: { field: 'bili_jct' } })
}

/**
 * 写请求失败时结果可能已经落库（超时/5xx 不代表没发出去），
 * 因此不能把 NETWORK 或可重试的 HTTP_ERROR 继续标为可重试，避免上层自动重发造成重复写入。
 */
export async function requestWrite(promise, requestId) {
  try {
    return await promise
  } catch (error) {
    if (error && typeof error === 'object' && !error.requestId) {
      error.requestId = requestId
    }
    if (error?.code === 'NETWORK' || (error?.code === 'HTTP_ERROR' && error.retryable === true)) {
      const wrapped = new BiliError('UNCONFIRMED', '写请求结果未知，请回读核查', { cause: error })
      wrapped.requestId = requestId
      throw wrapped
    }
    throw error
  }
}
