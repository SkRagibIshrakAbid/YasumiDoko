import { addDays, diffDays, startOfDay, todayKey, weekdayOf, type DateKey } from './time'
import type { Holiday } from './holidays/types'

/** How far ahead (and back) to look for days off. Covers a year of no weekends plus holidays. */
const SEARCH_LIMIT = 400

export interface OffDayRules {
  /** Weekdays that are always off, 0 = Sunday … 6 = Saturday. */
  weekendDays: readonly number[]
  holidays: ReadonlyMap<DateKey, Holiday>
  /** Whether public holidays count as days off. */
  countHolidays: boolean
}

export type OffReason = { kind: 'weekend' } | { kind: 'holiday'; holiday: Holiday }

export function offReason(key: DateKey, rules: OffDayRules): OffReason | null {
  if (rules.countHolidays) {
    const holiday = rules.holidays.get(key)
    if (holiday) return { kind: 'holiday', holiday }
  }
  return rules.weekendDays.includes(weekdayOf(key)) ? { kind: 'weekend' } : null
}

export function isOff(key: DateKey, rules: OffDayRules): boolean {
  return offReason(key, rules) !== null
}

export interface OffStretch {
  start: DateKey
  /** Last day off (inclusive). */
  end: DateKey
  length: number
  holidays: Holiday[]
}

function stretchFrom(start: DateKey, rules: OffDayRules): OffStretch {
  let end = start
  const holidays: Holiday[] = []
  for (let i = 0; i < SEARCH_LIMIT; i++) {
    const reason = offReason(end, rules)
    if (reason?.kind === 'holiday') holidays.push(reason.holiday)
    const next = addDays(end, 1)
    if (!isOff(next, rules)) break
    end = next
  }
  return { start, end, length: diffDays(start, end) + 1, holidays }
}

/** First day of the run of same-kind days (all off, or all working) containing `key`. */
function runStart(key: DateKey, off: boolean, rules: OffDayRules): DateKey {
  let start = key
  for (let i = 0; i < SEARCH_LIMIT; i++) {
    const prev = addDays(start, -1)
    if (isOff(prev, rules) !== off) break
    start = prev
  }
  return start
}

export function nextOffDay(from: DateKey, rules: OffDayRules): DateKey | null {
  for (let i = 0; i <= SEARCH_LIMIT; i++) {
    const key = addDays(from, i)
    if (isOff(key, rules)) return key
  }
  return null
}

export type WeekendStatus =
  | {
      kind: 'working'
      today: DateKey
      /** Instant the next day off begins. */
      target: number
      next: OffStretch
      /** Calendar days from today to the next day off (1 = tomorrow). */
      daysUntil: number
      /** 0–1 progress through the current run of working days. */
      progress: number
    }
  | {
      kind: 'off'
      today: DateKey
      /** Instant the current run of days off ends. */
      target: number
      current: OffStretch
      reason: OffReason
      progress: number
    }
  | { kind: 'never'; today: DateKey }

export function computeStatus(now: number, timeZone: string, rules: OffDayRules): WeekendStatus {
  const today = todayKey(now, timeZone)
  const reason = offReason(today, rules)

  if (reason) {
    const start = runStart(today, true, rules)
    const current = stretchFrom(start, rules)
    const begin = startOfDay(start, timeZone)
    const target = startOfDay(addDays(current.end, 1), timeZone)
    return { kind: 'off', today, target, current, reason, progress: clamp((now - begin) / (target - begin)) }
  }

  const nextKey = nextOffDay(today, rules)
  if (!nextKey) return { kind: 'never', today }
  const start = runStart(today, false, rules)
  const begin = startOfDay(start, timeZone)
  const target = startOfDay(nextKey, timeZone)
  return {
    kind: 'working',
    today,
    target,
    next: stretchFrom(nextKey, rules),
    daysUntil: diffDays(today, nextKey),
    progress: clamp((now - begin) / (target - begin)),
  }
}

/** The next run of at least `minLength` consecutive days off that includes a public holiday. */
export function nextLongWeekend(from: DateKey, rules: OffDayRules, minLength = 3): OffStretch | null {
  let key = from
  for (let guard = 0; guard < SEARCH_LIMIT; guard++) {
    const day = nextOffDay(key, rules)
    if (!day || diffDays(from, day) > SEARCH_LIMIT) return null
    // If we're already inside a run of days off, measure the whole run.
    const stretch = stretchFrom(day === from ? runStart(day, true, rules) : day, rules)
    // A stretch as long as the search window means "always off" — there is no meaningful long weekend.
    if (stretch.length >= SEARCH_LIMIT) return null
    if (stretch.length >= minLength && stretch.holidays.length > 0) return stretch
    key = addDays(stretch.end, 1)
  }
  return null
}

function clamp(n: number): number {
  return Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0
}
