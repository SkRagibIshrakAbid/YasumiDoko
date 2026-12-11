import { afterEach, describe, expect, it, vi } from 'vitest'
import { getHolidays } from '../holidays'
import { cityFromTimeZone } from '../weather'

describe('cityFromTimeZone', () => {
  it('maps legacy zone names to today’s city names', () => {
    expect(cityFromTimeZone('Asia/Calcutta')).toBe('Kolkata')
    expect(cityFromTimeZone('Europe/Kiev')).toBe('Kyiv')
    expect(cityFromTimeZone('Asia/Saigon')).toBe('Ho Chi Minh City')
    expect(cityFromTimeZone('America/Argentina/Buenos_Aires')).toBe('Buenos Aires')
    expect(cityFromTimeZone('Etc/GMT+3')).toBeNull()
    expect(cityFromTimeZone('UTC')).toBeNull()
  })
})

describe('Nager holiday filter', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('keeps UK-wide and England bank holidays, drops Scotland-only ones', async () => {
    const all = ['GB-ENG', 'GB-NIR', 'GB-SCT', 'GB-WLS']
    const body = [
      { date: '2027-01-01', name: "New Year's Day", localName: "New Year's Day", global: false, counties: all, types: ['Public'] },
      { date: '2027-01-04', name: '2 January', localName: '2 January', global: false, counties: ['GB-SCT'], types: ['Public'] },
      { date: '2027-03-26', name: 'Good Friday', localName: 'Good Friday', global: true, counties: null, types: ['Public'] },
      { date: '2027-03-29', name: 'Easter Monday', localName: 'Easter Monday', global: false, counties: ['GB-ENG', 'GB-WLS', 'GB-NIR'], types: ['Public'] },
    ]
    vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} })
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(body), { status: 200 })))
    const days = (await getHolidays('GB', 2027)).map((h) => h.date)
    expect(days).toEqual(['2027-01-01', '2027-03-26', '2027-03-29'])
  })

  it('drops regional holidays elsewhere', async () => {
    const body = [
      { date: '2027-01-01', name: 'New Year', localName: 'Neujahr', global: true, counties: null, types: ['Public'] },
      { date: '2027-05-27', name: 'Corpus Christi', localName: 'Fronleichnam', global: false, counties: ['DE-BW', 'DE-BY'], types: ['Public'] },
      { date: '2027-01-06', name: 'Epiphany', localName: 'Heilige Drei Könige', global: false, counties: ['DE-BW', 'DE-BY', 'DE-ST'], types: ['Public'] },
    ]
    vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} })
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(body), { status: 200 })))
    expect((await getHolidays('DE', 2027)).map((h) => h.date)).toEqual(['2027-01-01'])
  })
})
