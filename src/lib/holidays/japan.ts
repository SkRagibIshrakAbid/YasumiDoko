import { addDays, toKey, weekdayOf, type DateKey } from '../time'
import type { Holiday } from './types'

/**
 * Japanese national holidays (国民の祝日) computed from the rules in the
 * Act on National Holidays, so they work for any year without network access.
 * Accurate for 2007–2099 (the current substitute / citizens' holiday rules).
 */

type Name = readonly [en: string, ja: string]

const N = {
  newYear: ["New Year's Day", '元日'],
  comingOfAge: ['Coming of Age Day', '成人の日'],
  foundation: ['National Foundation Day', '建国記念の日'],
  emperor: ["The Emperor's Birthday", '天皇誕生日'],
  vernal: ['Vernal Equinox Day', '春分の日'],
  showa: ['Shōwa Day', '昭和の日'],
  constitution: ['Constitution Memorial Day', '憲法記念日'],
  greenery: ['Greenery Day', 'みどりの日'],
  children: ["Children's Day", 'こどもの日'],
  marine: ['Marine Day', '海の日'],
  mountain: ['Mountain Day', '山の日'],
  aged: ['Respect for the Aged Day', '敬老の日'],
  autumnal: ['Autumnal Equinox Day', '秋分の日'],
  sports: ['Sports Day', 'スポーツの日'],
  health: ['Health and Sports Day', '体育の日'],
  culture: ['Culture Day', '文化の日'],
  labour: ['Labour Thanksgiving Day', '勤労感謝の日'],
  substitute: ['Substitute Holiday', '振替休日'],
  citizens: ["Citizens' Holiday", '国民の休日'],
} as const satisfies Record<string, Name>

/** n-th occurrence (1-based) of `weekday` in a month. */
function nthWeekday(year: number, month: number, weekday: number, n: number): number {
  const first = new Date(Date.UTC(year, month - 1, 1)).getUTCDay()
  return 1 + ((weekday - first + 7) % 7) + (n - 1) * 7
}

/** Equinox day approximation used by the National Astronomical Observatory of Japan (1980–2099). */
export function vernalEquinoxDay(year: number): number {
  return Math.floor(20.8431 + 0.242194 * (year - 1980) - Math.floor((year - 1980) / 4))
}

export function autumnalEquinoxDay(year: number): number {
  return Math.floor(23.2488 + 0.242194 * (year - 1980) - Math.floor((year - 1980) / 4))
}

const MONDAY = 1
const SUNDAY = 0

export function japaneseHolidays(year: number): Holiday[] {
  const base = new Map<DateKey, Name>()
  const add = (month: number, day: number, name: Name) => base.set(toKey(year, month, day), name)

  add(1, 1, N.newYear)
  add(1, nthWeekday(year, 1, MONDAY, 2), N.comingOfAge)
  add(2, 11, N.foundation)
  if (year >= 2020) add(2, 23, N.emperor)
  else if (year <= 2018) add(12, 23, N.emperor)
  add(3, vernalEquinoxDay(year), N.vernal)
  add(4, 29, N.showa)
  add(5, 3, N.constitution)
  add(5, 4, N.greenery)
  add(5, 5, N.children)

  // The Tokyo 2020 Olympics (held 2021) moved three holidays in both years.
  if (year === 2020) {
    add(7, 23, N.marine)
    add(7, 24, N.sports)
    add(8, 10, N.mountain)
  } else if (year === 2021) {
    add(7, 22, N.marine)
    add(7, 23, N.sports)
    add(8, 8, N.mountain)
  } else {
    add(7, nthWeekday(year, 7, MONDAY, 3), N.marine)
    if (year >= 2016) add(8, 11, N.mountain)
    add(10, nthWeekday(year, 10, MONDAY, 2), year >= 2020 ? N.sports : N.health)
  }

  add(9, nthWeekday(year, 9, MONDAY, 3), N.aged)
  add(9, autumnalEquinoxDay(year), N.autumnal)
  add(11, 3, N.culture)
  add(11, 23, N.labour)

  const all = new Map(base)

  // Citizens' holiday: a non-holiday day sandwiched between two national holidays.
  for (const key of base.keys()) {
    const next = addDays(key, 1)
    const after = addDays(key, 2)
    if (!base.has(next) && base.has(after) && weekdayOf(next) !== SUNDAY) all.set(next, N.citizens)
  }

  // Substitute holiday: a holiday on Sunday moves to the next day that is not already a holiday.
  for (const key of base.keys()) {
    if (weekdayOf(key) !== SUNDAY) continue
    let sub = addDays(key, 1)
    while (all.has(sub)) sub = addDays(sub, 1)
    all.set(sub, N.substitute)
  }

  return [...all.entries()]
    .filter(([key]) => key.startsWith(`${year}-`))
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([date, [name, localName]]) => ({ date, name, localName }))
}
