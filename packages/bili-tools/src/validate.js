import { BiliError } from '@fishtank/shared'

const NUMERIC_STRING = /^\d+$/
const BV_PATTERN = /^BV[0-9A-Za-z]{10}$/

const badArgument = (field, message) =>
  new BiliError('BAD_ARGUMENTS', message, { details: { field } })

// 字符串 ID 全链路按字符串处理（B 站动态 oid 可达 19 位，不能转 Number）；
// number 仅接受正的安全整数。
export function requirePositiveId(value, field) {
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (!NUMERIC_STRING.test(trimmed) || /^0+$/.test(trimmed)) {
      throw badArgument(field, `${field} 必须是正整数：${String(value)}`)
    }
    return trimmed
  }
  if (typeof value === 'number' && Number.isSafeInteger(value) && value > 0) {
    return String(value)
  }
  throw badArgument(field, `${field} 必须是正整数：${String(value)}`)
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
  if (!Number.isSafeInteger(pn) || pn < 1) {
    throw badArgument('pn', `pn 必须是大于等于 1 的整数：${String(pn)}`)
  }
}
