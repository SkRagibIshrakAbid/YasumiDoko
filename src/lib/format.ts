import { keyToDate, type DateKey } from './time'

const cache = new Map<string, Intl.DateTimeFormat>()

function fmt(locale: string, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const id = locale + JSON.stringify(options)
  let f = cache.get(id)
  if (!f) {
    f = new Intl.DateTimeFormat(locale, options)
    cache.set(id, f)
  }
  return f
}

export function formatClock(epoch: number, timeZone: string, locale: string, hour12: boolean): string {
  return fmt(locale, { timeZone, hour: '2-digit', minute: '2-digit', second: '2-digit', hour12 }).format(epoch)
}

export function formatLongDate(epoch: number, timeZone: string, locale: string): string {
  return fmt(locale, { timeZone, weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }).format(epoch)
}

/** Short zone label such as "JST" or "GMT+6". */
export function zoneLabel(epoch: number, timeZone: string, locale: string): string {
  const part = fmt(locale, { timeZone, timeZoneName: 'short' })
    .formatToParts(epoch)
    .find((p) => p.type === 'timeZoneName')
  return part?.value ?? timeZone
}

/** Format a calendar day (no timezone shifting). */
export function formatDay(key: DateKey, locale: string, options: Intl.DateTimeFormatOptions): string {
  return fmt(locale, { ...options, timeZone: 'UTC' }).format(keyToDate(key))
}

export function weekdayName(weekday: number, locale: string, width: 'long' | 'short' | 'narrow' = 'short'): string {
  // 2023-01-01 was a Sunday.
  return formatDay(`2023-01-0${weekday + 1}`, locale, { weekday: width })
}

export function countryName(code: string, locale: string): string {
  try {
    return new Intl.DisplayNames([locale], { type: 'region' }).of(code) ?? code
  } catch {
    return code
  }
}

export function flagEmoji(code: string): string {
  return code.length === 2 ? String.fromCodePoint(...[...code.toUpperCase()].map((c) => 0x1f1a5 + c.charCodeAt(0))) : '🏳️'
}
