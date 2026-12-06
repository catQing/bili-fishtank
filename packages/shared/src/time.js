import { BiliError } from './errors.js'

const TZ = 'Asia/Shanghai'

// 中国自 1991 年起不再使用夏令时，因此固定 +08:00；只支持现代日期。
const ISO_FORMAT = new Intl.DateTimeFormat('sv-SE', {
  timeZone: TZ,
  year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', second: '2-digit'
})
const DAY_FORMAT = new Intl.DateTimeFormat('sv-SE', { timeZone: TZ })

function timestampSeconds(seconds) {
  const isNumber = typeof seconds === 'number' && Number.isFinite(seconds)
  const isNumericString =
    typeof seconds === 'string' && seconds.trim() !== '' && Number.isFinite(Number(seconds))
  if (!isNumber && !isNumericString) {
    throw new BiliError('BAD_TIMESTAMP', `Invalid timestamp: ${String(seconds)}`)
  }
  return Number(seconds)
}

export function toIso(seconds) {
  const date = new Date(timestampSeconds(seconds) * 1000)
  return ISO_FORMAT.format(date).replace(' ', 'T') + '+08:00'
}

export function nowIso() {
  return toIso(Math.floor(Date.now() / 1000))
}

export function localDayKey(date = new Date()) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    throw new BiliError('BAD_DATE', 'localDayKey expects a valid Date')
  }
  return DAY_FORMAT.format(date)
}
