import { BiliError } from '@fishtank/shared'

const NUMERIC_STRING = /^\d+$/
const BV_PATTERN = /^BV[0-9A-Za-z]{10}$/

const badArgument = (field, message) =>
  new BiliError('BAD_ARGUMENTS', message, { details: { field } })

// 接受正的安全整数或纯数字字符串（先 trim）；返回规范化后的字符串。
export function requirePositiveId(value, field) {
  const normalized = typeof value === 'string' ? value.trim() : value
  let numeric
  if (typeof normalized === 'number') {
    numeric = normalized
  } else if (typeof normalized === 'string' && NUMERIC_STRING.test(normalized)) {
    numeric = Number(normalized)
  } else {
    throw badArgument(field, `${field} 必须是正整数：${String(value)}`)
  }
  if (!Number.isSafeInteger(numeric) || numeric <= 0) {
    throw badArgument(field, `${field} 必须是正整数：${String(value)}`)
  }
  return String(numeric)
}

export function assertAllowedValue(value, field, allowed) {
  if (!allowed.has(value)) {
    throw badArgument(field, `${field} 非法：${String(value)}`)
  }
}

export function assertBvid(bvid) {
  if (bvid === undefined || bvid === null) return
  if (typeof bvid !== 'string' || !BV_PATTERN.test(bvid)) {
    throw badArgument('bvid', `bvid 必须是合法的 BV 号：${String(bvid)}`)
  }
}

export function assertPagination({ ps, pn }) {
  if (!Number.isInteger(ps) || ps < 1 || ps > 50) {
    throw badArgument('ps', `ps 必须是 1-50 的整数：${String(ps)}`)
  }
  if (!Number.isInteger(pn) || pn < 1) {
    throw badArgument('pn', `pn 必须是大于等于 1 的整数：${String(pn)}`)
  }
}
