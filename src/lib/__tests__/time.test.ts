import { describe, expect, it } from 'vitest'
import { addDays, diffDays, getZonedParts, startOfDay, todayKey, weekdayOf, zonedTimeToEpoch } from '../time'

describe('calendar keys', () => {
  it('adds days across month, year and leap boundaries', () => {
    expect(addDays('2024-02-28', 1)).toBe('2024-02-29')
    expect(addDays('2024-02-29', 1)).toBe('2024-03-01')
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2027-01-01', -1)).toBe('2026-12-31')
  })

  it('counts days and weekdays', () => {
    expect(diffDays('2026-12-11', '2026-12-13')).toBe(2)
    expect(weekdayOf('2026-12-11')).toBe(5) // Friday
    expect(weekdayOf('2023-01-01')).toBe(0) // Sunday
  })
})

describe('timezones', () => {
  it('finds today in a zone ahead of UTC', () => {
    // 2026-12-11 20:00 UTC is already the 12th in Tokyo.
    const t = Date.UTC(2026, 11, 11, 20)
    expect(todayKey(t, 'UTC')).toBe('2026-12-11')
    expect(todayKey(t, 'Asia/Tokyo')).toBe('2026-12-12')
    expect(todayKey(t, 'America/Los_Angeles')).toBe('2026-12-11')
  })

  it('converts wall time to an instant', () => {
    expect(zonedTimeToEpoch('Asia/Tokyo', 2026, 12, 12)).toBe(Date.UTC(2026, 11, 11, 15))
    expect(zonedTimeToEpoch('America/New_York', 2026, 7, 4, 9)).toBe(Date.UTC(2026, 6, 4, 13))
    expect(zonedTimeToEpoch('Asia/Kolkata', 2026, 1, 1)).toBe(Date.UTC(2025, 11, 31, 18, 30))
  })

  it('handles a DST spring-forward day (2026-03-08 in New York)', () => {
    const midnight = startOfDay('2026-03-08', 'America/New_York')
    expect(midnight).toBe(Date.UTC(2026, 2, 8, 5))
    const next = startOfDay('2026-03-09', 'America/New_York')
    expect(next - midnight).toBe(23 * 3_600_000)
  })

  it('handles a DST fall-back day (2026-11-01 in New York)', () => {
    const day = startOfDay('2026-11-01', 'America/New_York')
    const next = startOfDay('2026-11-02', 'America/New_York')
    expect(next - day).toBe(25 * 3_600_000)
  })

  it('returns the first instant of a day whose midnight does not exist', () => {
    // Santiago skips 00:00–01:00 on 2026-09-06 (clocks jump to 01:00).
    const start = startOfDay('2026-09-06', 'America/Santiago')
    const p = getZonedParts(start, 'America/Santiago')
    expect([p.day, p.hour, p.minute]).toEqual([6, 1, 0])
    const p2 = getZonedParts(start - 1000, 'America/Santiago')
    expect(p2.day).toBe(5)
  })
})
