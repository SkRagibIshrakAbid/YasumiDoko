import { describe, expect, it } from 'vitest'
import { japaneseHolidays } from '../holidays/japan'
import { startOfDay } from '../time'
import { computeStatus, nextLongWeekend, type OffDayRules } from '../weekend'

const TZ = 'Asia/Tokyo'
const jp = new Map([2025, 2026, 2027].flatMap((y) => japaneseHolidays(y)).map((h) => [h.date, h]))
const rules = (over: Partial<OffDayRules> = {}): OffDayRules => ({
  weekendDays: [0, 6],
  holidays: jp,
  countHolidays: true,
  ...over,
})
const at = (key: string, hour = 0) => startOfDay(key, TZ) + hour * 3_600_000

describe('computeStatus', () => {
  it('counts down from Friday afternoon to Saturday midnight', () => {
    const s = computeStatus(at('2026-12-11', 15), TZ, rules())
    expect(s.kind).toBe('working')
    if (s.kind !== 'working') return
    expect(s.daysUntil).toBe(1)
    expect(s.target).toBe(at('2026-12-12'))
    expect(s.next).toMatchObject({ start: '2026-12-12', end: '2026-12-13', length: 2 })
    // Mon 00:00 → Sat 00:00 is 120h; Fri 15:00 is 111h in.
    expect(s.progress).toBeCloseTo(111 / 120, 5)
  })

  it('reports a day off and when it ends', () => {
    const s = computeStatus(at('2026-12-13', 12), TZ, rules())
    expect(s.kind).toBe('off')
    if (s.kind !== 'off') return
    expect(s.target).toBe(at('2026-12-14'))
    expect(s.current.length).toBe(2)
    expect(s.progress).toBeCloseTo(36 / 48, 5)
  })

  it('treats public holidays as days off and joins them into one stretch', () => {
    // Silver Week 2026: Sat 19 – Wed 23 September.
    const s = computeStatus(at('2026-09-18', 9), TZ, rules())
    expect(s.kind).toBe('working')
    if (s.kind !== 'working') return
    expect(s.next).toMatchObject({ start: '2026-09-19', end: '2026-09-23', length: 5 })
    expect(s.next.holidays.map((h) => h.localName)).toEqual(['敬老の日', '国民の休日', '秋分の日'])
  })

  it('ignores holidays when told to', () => {
    const s = computeStatus(at('2026-09-21', 9), TZ, rules({ countHolidays: false }))
    expect(s.kind).toBe('working')
  })

  it('crosses the year boundary', () => {
    const s = computeStatus(at('2026-12-31', 9), TZ, rules())
    expect(s.kind).toBe('working')
    if (s.kind !== 'working') return
    // 1 Jan (holiday) + Sat 2 + Sun 3.
    expect(s.next).toMatchObject({ start: '2027-01-01', end: '2027-01-03', length: 3 })
  })

  it('handles a Friday + Saturday weekend', () => {
    const s = computeStatus(at('2026-12-10', 9), TZ, rules({ weekendDays: [5, 6], holidays: new Map() }))
    expect(s.kind).toBe('working')
    if (s.kind === 'working') expect(s.next.start).toBe('2026-12-11')
  })

  it('reports "never" when there are no days off at all', () => {
    expect(computeStatus(at('2026-12-10'), TZ, rules({ weekendDays: [], holidays: new Map() })).kind).toBe('never')
  })

  it('still finds a holiday when there is no weekend', () => {
    const s = computeStatus(at('2026-12-10'), TZ, rules({ weekendDays: [] }))
    expect(s.kind).toBe('working')
    if (s.kind === 'working') expect(s.next.start).toBe('2027-01-01')
  })
})

describe('nextLongWeekend', () => {
  it('finds the next 3+ day break that includes a holiday', () => {
    expect(nextLongWeekend('2026-12-11', rules())).toMatchObject({ start: '2027-01-01', end: '2027-01-03', length: 3 })
    expect(nextLongWeekend('2026-09-01', rules())).toMatchObject({ start: '2026-09-19', length: 5 })
  })

  it('measures the whole break when starting inside it', () => {
    expect(nextLongWeekend('2026-09-21', rules())).toMatchObject({ start: '2026-09-19', end: '2026-09-23' })
  })
})

describe('regressions', () => {
  it('has no long weekend when every day is off', () => {
    expect(nextLongWeekend('2026-12-11', rules({ weekendDays: [0, 1, 2, 3, 4, 5, 6] }))).toBeNull()
  })
})
