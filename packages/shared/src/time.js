const TZ = 'Asia/Shanghai'

export function toIso(seconds) {
  const date = new Date(Number(seconds) * 1000)
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: TZ,
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit'
  }).format(date).replace(' ', 'T') + '+08:00'
}

export function nowIso() {
  return toIso(Math.floor(Date.now() / 1000))
}

export function localDayKey(date = new Date()) {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: TZ }).format(date)
}
