import { reactive, watch } from 'vue'
import { browserTimeZone, isValidTimeZone } from '@/lib/time'
import { HOLIDAY_COUNTRIES, isHolidayCountry, type CountryCode } from '@/lib/holidays/countries'
import type { Place } from '@/lib/weather'
import type { Language } from '@/i18n'

export type Theme = 'auto' | 'light' | 'dark'

export interface Settings {
  timeZone: string
  language: Language
  /** 0 = Sunday … 6 = Saturday */
  weekendDays: number[]
  holidayCountry: CountryCode
  countHolidays: boolean
  hour12: boolean
  theme: Theme
  particles: boolean
  /** null = derive from the timezone's city */
  place: Place | null
  /** Whether we've already asked for the device location (only done once, on first visit). */
  locationAsked: boolean
  unit: 'c' | 'f'
}

const STORAGE_KEY = 'yasumidoko:settings:v1'
const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
// Kept local (rather than importing from i18n) to avoid a circular import at module load.
const LANGS: readonly Language[] = ['en', 'ja']

function navigatorLanguages(): readonly string[] {
  return typeof navigator === 'undefined' ? [] : navigator.languages?.length ? navigator.languages : [navigator.language]
}

export function defaultSettings(): Settings {
  const timeZone = browserTimeZone()
  const langs = navigatorLanguages()
  const language: Language = langs.some((l) => l.toLowerCase().startsWith('ja')) ? 'ja' : 'en'
  const region = langs.map((l) => l.split('-')[1]?.toUpperCase()).find((r) => r && isHolidayCountry(r))
  const holidayCountry: CountryCode =
    timeZone === 'Asia/Tokyo' || language === 'ja' ? 'JP' : region && region !== 'NONE' ? (region as CountryCode) : 'none'
  return {
    timeZone,
    language,
    weekendDays: [0, 6],
    holidayCountry,
    countHolidays: true,
    hour12: false,
    // Follow the operating system's light/dark setting until the user picks one.
    theme: 'auto',
    particles: true,
    place: null,
    locationAsked: false,
    unit: 'c',
  }
}

/** Pick up preferences saved by the original PHP version (cookies) on a first visit. */
function fromLegacyCookies(): Partial<Settings> {
  if (typeof document === 'undefined') return {}
  const decode = (v: string) => {
    try {
      return decodeURIComponent(v)
    } catch {
      return v
    }
  }
  const jar: Record<string, string | undefined> = Object.fromEntries(
    document.cookie.split(';').map((c) => {
      const i = c.indexOf('=')
      return [c.slice(0, i).trim(), decode(c.slice(i + 1))]
    }),
  )
  const out: Partial<Settings> = {}
  if (jar.user_timezone && isValidTimeZone(jar.user_timezone)) out.timeZone = jar.user_timezone
  if (jar.user_language === 'en' || jar.user_language === 'ja') out.language = jar.user_language
  if (jar.weekend_days !== undefined) {
    out.weekendDays = jar.weekend_days.split(',').map((d: string) => DAY_NAMES.indexOf(d)).filter((d: number) => d >= 0)
  }
  return out
}

function sanitize(raw: Partial<Settings>, base: Settings): Settings {
  const s = { ...base }
  if (typeof raw.timeZone === 'string' && isValidTimeZone(raw.timeZone)) s.timeZone = raw.timeZone
  if (typeof raw.language === 'string' && LANGS.includes(raw.language)) s.language = raw.language
  if (Array.isArray(raw.weekendDays)) {
    s.weekendDays = [...new Set(raw.weekendDays.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))].sort()
  }
  if (typeof raw.holidayCountry === 'string' && isHolidayCountry(raw.holidayCountry)) s.holidayCountry = raw.holidayCountry
  if (typeof raw.countHolidays === 'boolean') s.countHolidays = raw.countHolidays
  if (typeof raw.hour12 === 'boolean') s.hour12 = raw.hour12
  if (raw.theme === 'auto' || raw.theme === 'light' || raw.theme === 'dark') s.theme = raw.theme
  if (typeof raw.particles === 'boolean') s.particles = raw.particles
  if (typeof raw.locationAsked === 'boolean') s.locationAsked = raw.locationAsked
  if (raw.unit === 'c' || raw.unit === 'f') s.unit = raw.unit
  const p = raw.place
  if (p === null) s.place = null
  else if (p && typeof p.name === 'string' && Number.isFinite(p.latitude) && Number.isFinite(p.longitude)) {
    s.place = {
      name: p.name,
      detail: typeof p.detail === 'string' ? p.detail : undefined,
      latitude: p.latitude,
      longitude: p.longitude,
      geo: p.geo === true ? true : undefined,
    }
  }
  return s
}

function load(): Settings {
  const base = defaultSettings()
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) return sanitize(JSON.parse(raw), base)
  } catch {
    /* corrupted or blocked storage: fall through to defaults */
  }
  try {
    return sanitize(fromLegacyCookies(), base)
  } catch {
    return base
  }
}

export const settings = reactive<Settings>(load())

watch(
  settings,
  (value) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(value))
    } catch {
      /* private mode etc. — settings still work for this visit */
    }
  },
  { deep: true },
)

export function resetSettings() {
  Object.assign(settings, defaultSettings(), { locationAsked: true })
}

export { HOLIDAY_COUNTRIES }
