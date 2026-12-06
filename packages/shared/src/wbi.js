import crypto from 'node:crypto'

export const MIXIN_KEY_ENC_TAB = [
  46, 47, 18, 2, 53, 8, 23, 32, 15, 50, 10, 31, 58, 3, 45, 35, 27, 43, 5, 49,
  33, 9, 42, 19, 29, 28, 14, 39, 12, 38, 41, 13, 37, 48, 7, 16, 24, 55, 40,
  61, 26, 17, 0, 1, 60, 51, 30, 4, 22, 25, 54, 21, 56, 59, 6, 63, 57, 62, 11,
  36, 20, 34, 44, 52
]

const keyOf = (url) => String(url).split('/').at(-1).split('.')[0]

export function mixinKeyFrom(images) {
  const raw = keyOf(images?.img_url ?? '') + keyOf(images?.sub_url ?? '')
  if (raw.length !== 64) throw new Error('WBI key pair is incomplete')
  return MIXIN_KEY_ENC_TAB.map((i) => raw[i]).join('').slice(0, 32)
}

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
