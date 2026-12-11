/**
 * Timezone-aware calendar helpers.
 *
 * Calendar days are handled as `DateKey` strings ("YYYY-MM-DD") so they never get
 * silently shifted by the browser's own timezone. Instants are epoch milliseconds.
 */

export type DateKey = string

export interface ZonedParts {
  year: number
  month: number // 1-12
  day: number
  hour: number // 0-23
  minute: number
  second: number
  weekday: number // 0 = Sunday … 6 = Saturday
}

const DAY_MS = 86_400_000
const formatterCache = new Map<string, Intl.DateTimeFormat>()

function partsFormatter(timeZone: string): Intl.DateTimeFormat {
  let f = formatterCache.get(timeZone)
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hourCycle: 'h23',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
    })
    formatterCache.set(timeZone, f)
  }
  return f
}

export function isValidTimeZone(timeZone: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone })
    return true
  } catch {
    return false
  }
}

export function browserTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Tokyo'
  } catch {
    return 'Asia/Tokyo'
  }
}

/** All IANA zones the runtime knows, with a small fallback list for old browsers. */
export function listTimeZones(): string[] {
  const intl = Intl as typeof Intl & { supportedValuesOf?: (key: string) => string[] }
  const zones = intl.supportedValuesOf?.('timeZone') ?? [
    'UTC', 'Asia/Tokyo', 'Asia/Dhaka', 'Asia/Kolkata', 'Asia/Singapore', 'Asia/Shanghai', 'Asia/Seoul',
    'Australia/Sydney', 'Europe/London', 'Europe/Berlin', 'Europe/Paris', 'America/New_York',
    'America/Chicago', 'America/Denver', 'America/Los_Angeles', 'America/Sao_Paulo', 'Pacific/Auckland',
  ]
  return zones.includes('UTC') ? zones : ['UTC', ...zones]
}

export function getZonedParts(epoch: number, timeZone: string): ZonedParts {
  const out: Record<string, number> = {}
  for (const p of partsFormatter(timeZone).formatToParts(new Date(epoch))) {
    if (p.type !== 'literal') out[p.type] = Number(p.value)
  }
  const year = out.year!
  const month = out.month!
  const day = out.day!
  // Some engines still report midnight as hour 24.
  const hour = out.hour! % 24
  return {
    year,
    month,
    day,
    hour,
    minute: out.minute!,
    second: out.second!,
    weekday: new Date(Date.UTC(year, month - 1, day)).getUTCDay(),
  }
}

/** Offset of `timeZone` from UTC at the given instant, in ms (e.g. +9h for Tokyo). */
export function timeZoneOffset(epoch: number, timeZone: string): number {
  const p = getZonedParts(epoch, timeZone)
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second)
  return asUtc - Math.floor(epoch / 1000) * 1000
}

/**
 * Epoch ms of a wall-clock time in `timeZone`. For wall times skipped by a DST jump
 * this returns the instant just after the gap, which is what a countdown wants.
 */
export function zonedTimeToEpoch(
  timeZone: string,
  year: number,
  month: number,
  day: number,
  hour = 0,
  minute = 0,
  second = 0,
): number {
  const wall = Date.UTC(year, month - 1, day, hour, minute, second)
  // Offsets a day either side of the wall time bracket any single DST transition.
  const before = wall - timeZoneOffset(wall - DAY_MS, timeZone)
  const after = wall - timeZoneOffset(wall + DAY_MS, timeZone)
  const matches = (epoch: number) => {
    const p = getZonedParts(epoch, timeZone)
    return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) === wall
  }
  const valid = [before, after].filter(matches)
  // Ambiguous (fall back): take the earlier instant. Gap (spring forward): the later
  // candidate is exactly the transition instant, i.e. the first moment of that wall time.
  return valid.length ? Math.min(...valid) : Math.max(before, after)
}

// ---- Calendar-day helpers (timezone free) ----

export function toKey(year: number, month: number, day: number): DateKey {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

export function parseKey(key: DateKey): { year: number; month: number; day: number } {
  const [y, m, d] = key.split('-').map(Number)
  return { year: y!, month: m!, day: d! }
}

function keyToUtc(key: DateKey): number {
  const { year, month, day } = parseKey(key)
  return Date.UTC(year, month - 1, day)
}

function utcToKey(utc: number): DateKey {
  const d = new Date(utc)
  return toKey(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate())
}

export function addDays(key: DateKey, n: number): DateKey {
  return utcToKey(keyToUtc(key) + n * DAY_MS)
}

export function diffDays(from: DateKey, to: DateKey): number {
  return Math.round((keyToUtc(to) - keyToUtc(from)) / DAY_MS)
}

export function weekdayOf(key: DateKey): number {
  return new Date(keyToUtc(key)).getUTCDay()
}

export function todayKey(epoch: number, timeZone: string): DateKey {
  const p = getZonedParts(epoch, timeZone)
  return toKey(p.year, p.month, p.day)
}

/** Epoch ms of local midnight at the start of `key` in `timeZone`. */
export function startOfDay(key: DateKey, timeZone: string): number {
  const { year, month, day } = parseKey(key)
  return zonedTimeToEpoch(timeZone, year, month, day)
}

/** A Date whose UTC fields equal the calendar day — safe to format with `timeZone: 'UTC'`. */
export function keyToDate(key: DateKey): Date {
  return new Date(keyToUtc(key) + 12 * 3_600_000)
}

export interface Duration {
  days: number
  hours: number
  minutes: number
  seconds: number
  totalMs: number
}

export function splitDuration(ms: number): Duration {
  const totalMs = Math.max(0, ms)
  const s = Math.floor(totalMs / 1000)
  return {
    days: Math.floor(s / 86_400),
    hours: Math.floor((s % 86_400) / 3_600),
    minutes: Math.floor((s % 3_600) / 60),
    seconds: s % 60,
    totalMs,
  }
}
