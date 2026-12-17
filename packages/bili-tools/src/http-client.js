import { BiliError } from '@fishtank/shared'
import { throwIfRisk } from './risk.js'

export const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'

export async function requestJson({
  url,
  method = 'GET',
  params = null,
  form = null,
  json = null,
  cookie = '',
  referer = 'https://www.bilibili.com/',
  fetchImpl = fetch,
  timeoutMs = 20000
}) {
  const target = new URL(url)
  if (params) {
    target.search = Object.keys(params)
      .map((k) => `${encodeURIComponent(k)}=${encodeURIComponent(String(params[k]))}`)
      .join('&')
  }
  const headers = {
    'user-agent': UA,
    referer,
    accept: 'application/json, text/plain, */*'
  }
  if (cookie) headers.cookie = cookie
  let body
  if (form) {
    body = new URLSearchParams(form).toString()
    headers['content-type'] = 'application/x-www-form-urlencoded'
  }
  if (json !== null) {
    body = JSON.stringify(json)
    headers['content-type'] = 'application/json'
  }
  let response
  try {
    response = await fetchImpl(target, { method, headers, body, signal: AbortSignal.timeout(timeoutMs) })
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
    let payload = null
    try {
      payload = JSON.parse(text)
    } catch {
      payload = null
    }
    throw new BiliError('HTTP_ERROR', `HTTP ${response.status}`, {
      retryable: response.status >= 500,
      details: { status: response.status, payload }
    })
  }
  let payload
  try {
    payload = JSON.parse(text)
  } catch (error) {
    throw new BiliError('NON_JSON', `HTTP ${response.status} 非 JSON`, { retryable: false, cause: error })
  }
  throwIfRisk(payload)
  return payload
}
