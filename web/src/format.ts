const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

/** 138028160146 -> "138B", 4618646635 -> "4.6B", 469157 -> "469K" */
export function short(n: number): string {
  const units: [number, string][] = [
    [1e12, 'T'],
    [1e9, 'B'],
    [1e6, 'M'],
    [1e3, 'K'],
  ]
  for (const [size, unit] of units) {
    if (Math.abs(n) >= size) {
      const v = n / size
      const digits = v >= 100 ? 0 : v >= 10 ? 1 : 1
      return `${Number(v.toFixed(digits))}${unit}`
    }
  }
  return String(Math.round(n))
}

/** 138028160146 -> "138 billion" */
export function words(n: number): string {
  const units: [number, string][] = [
    [1e12, 'trillion'],
    [1e9, 'billion'],
    [1e6, 'million'],
    [1e3, 'thousand'],
  ]
  for (const [size, unit] of units) if (n >= size) return `${Number((n / size).toFixed(n / size >= 10 ? 0 : 1))} ${unit}`
  return String(Math.round(n))
}

export const int = (n: number) => Math.round(n).toLocaleString('en-US')

export const money = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`

const parse = (date: string) => {
  const [y, m, d] = date.split('-').map(Number)
  return new Date(y, m - 1, d)
}

/** "2026-10-23" -> "October 23" */
export const day = (date: string) => {
  const d = parse(date)
  return `${MONTHS[d.getMonth()]} ${d.getDate()}`
}

/** "2026-10-23" -> "Oct 23" */
export const dayShort = (date: string) => {
  const d = parse(date)
  return `${MONTHS[d.getMonth()].slice(0, 3)} ${d.getDate()}`
}

export const weekday = (date: string) => WEEKDAYS[parse(date).getDay()]

export const monthName = (i: number) => MONTHS[i]

/** 573 -> "9h 33m" */
export function duration(minutes: number): string {
  const h = Math.floor(minutes / 60)
  const m = Math.round(minutes % 60)
  if (!h) return `${m}m`
  return m ? `${h}h ${m}m` : `${h}h`
}

/** "16:05" -> "4:05 PM" */
export function clock(time: string): string {
  const [h, m] = time.split(':').map(Number)
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`
}

export const hourLabel = (h: number) => `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`

export const escape = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

export const plural = (n: number, one: string, many = `${one}s`) => `${int(n)} ${n === 1 ? one : many}`
