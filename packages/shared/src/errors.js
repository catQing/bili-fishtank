export class BiliError extends Error {
  constructor(code, message, { retryable = false, details = null, cause = null } = {}) {
    super(message)
    this.name = 'BiliError'
    this.code = code
    this.retryable = retryable
    this.details = details
    this.cause = cause
  }
}

export const isRetryable = (error) => Boolean(error?.retryable)
