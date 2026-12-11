import { japaneseHolidays } from './japan'
import type { CountryCode } from './countries'
import type { Holiday } from './types'

export type { Holiday } from './types'

const CACHE_PREFIX = 'yasumidoko:holidays:v1:'
const CACHE_TTL = 1000 * 60 * 60 * 24 * 14

interface NagerHoliday {
  date: string
  localName: string
  name: string
  global: boolean
  counties: string[] | null
  types?: string[]
}

function readCache(key: string): Holiday[] | null {
  try {
    const raw = localStorage.getItem(CACHE_PREFIX + key)
    if (!raw) return null
    const { at, data } = JSON.parse(raw) as { at: number; data: Holiday[] }
    return Date.now() - at < CACHE_TTL ? data : null
  } catch {
    return null
  }
}

function writeCache(key: string, data: Holiday[]) {
  try {
    localStorage.setItem(CACHE_PREFIX + key, JSON.stringify({ at: Date.now(), data }))
  } catch {
    /* storage full or disabled — the data is still used for this session */
  }
}

async function fetchNager(country: string, year: number, signal?: AbortSignal): Promise<Holiday[]> {
  const res = await fetch(`https://date.nager.at/api/v3/PublicHolidays/${year}/${country}`, { signal })
  if (res.status === 204 || res.status === 404) return []
  if (!res.ok) throw new Error(`Holiday service answered ${res.status}`)
  const list = (await res.json()) as NagerHoliday[]
  // Nation-wide public holidays only: regional ones would mark days off for most users that aren't.
  // The UK is the exception: Nager lists even UK-wide days (New Year's Day) per nation, and the
  // England & Wales bank holidays apply to the large majority of people, so those count too.
  const nationwide = (h: NagerHoliday) => h.global || (country === 'GB' && !!h.counties?.includes('GB-ENG'))
  const seen = new Set<string>()
  return list
    .filter((h) => nationwide(h) && (!h.types || h.types.includes('Public')))
    .filter((h) => (seen.has(h.date) ? false : (seen.add(h.date), true)))
    .map((h) => ({ date: h.date, name: h.name, localName: h.localName }))
}

/** Public holidays for one country and year. Japan never touches the network. */
export async function getHolidays(country: CountryCode, year: number, signal?: AbortSignal): Promise<Holiday[]> {
  if (country === 'none') return []
  if (country === 'JP') return japaneseHolidays(year)
  const key = `${country}:${year}`
  const cached = readCache(key)
  if (cached) return cached
  const data = await fetchNager(country, year, signal)
  writeCache(key, data)
  return data
}
