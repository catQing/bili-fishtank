import crypto from 'node:crypto'
import { BiliError } from './errors.js'

export const MIXIN_KEY_ENC_TAB = Object.freeze([
  46, 47, 18, 2, 53, 8, 23, 32, 15, 50, 10, 31, 58, 3, 45, 35, 27, 43, 5, 49,
  33, 9, 42, 19, 29, 28, 14, 39, 12, 38, 41, 13, 37, 48, 7, 16, 24, 55, 40,
  61, 26, 17, 0, 1, 60, 51, 30, 4, 22, 25, 54, 21, 56, 59, 6, 63, 57, 62, 11,
  36, 20, 34, 44, 52
])

const HEX_KEY = /^[0-9a-f]{32}$/i

const keyOf = (url) => {
  try {
    const { pathname } = new URL(String(url), 'https://i0.hdslb.com')
    return (pathname.split('/').at(-1) ?? '').split('.')[0]
  } catch {
    return ''
  }
}

export function mixinKeyFrom(images) {
  const imgKey = keyOf(images?.img_url ?? '')
  const subKey = keyOf(images?.sub_url ?? '')
  if (!HEX_KEY.test(imgKey) || !HEX_KEY.test(subKey)) {
    throw new BiliError('WBI_KEY_INVALID', 'WBI key pair must contain two 32-character hex keys')
  }
  const raw = imgKey + subKey
  return MIXIN_KEY_ENC_TAB.map((i) => raw[i]).join('').slice(0, 32)
}

/**
 * 按 B 站 WBI 规则签名查询参数。
 *
 * 返回的 `query` 仅用于签名与测试，实际请求时不要把它作为 `query` 字段发送；
 * 实际发送的参数必须与签名使用完全相同的编码（空格为 `%20`，不能改用
 * `URLSearchParams` 的 `+`），并带上 `wts` 与 `w_rid`。
 *
 * @param {Record<string, string | number>} params
 * @param {{ img_url: string, sub_url: string }} images
 * @param {number} [nowMs] 当前毫秒时间戳，测试可注入
 * @returns {Record<string, string | number> & { w_rid: string, query: string }}
 */
export function signWbi(params, images, nowMs = Date.now()) {
  const key = mixinKeyFrom(images)
  const values = { ...params, wts: Math.floor(nowMs / 1000) }
  delete values.w_rid
  const clean = (value) => String(value).replace(/[!'()*]/g, '')
  const query = Object.keys(values)
    .sort()
    .map((k) => `${encodeURIComponent(k)}=${encodeURIComponent(clean(values[k]))}`)
    .join('&')
  const w_rid = crypto.createHash('md5').update(query + key).digest('hex')
  return { ...values, w_rid, query: `${query}&w_rid=${w_rid}` }
}
