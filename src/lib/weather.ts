/**
 * Weather from Open-Meteo (https://open-meteo.com): free, keyless and CORS-friendly.
 */

export interface Place {
  name: string
  /** Region / country line shown under the name. */
  detail?: string
  latitude: number
  longitude: number
  /** Came from the device's geolocation; shown as "My location" in the current language. */
  geo?: boolean
}

export interface DailyForecast {
  date: string
  code: number
  max: number
  min: number
  precipitation: number | null
}

export interface Forecast {
  current: {
    temperature: number
    apparent: number
    code: number
    isDay: boolean
    wind: number
    humidity: number
  }
  daily: DailyForecast[]
  units: { temperature: string; wind: string }
}

export type WeatherKind = 'clear' | 'mostlyClear' | 'partlyCloudy' | 'cloudy' | 'fog' | 'drizzle' | 'rain' | 'snow' | 'showers' | 'thunder'

export function weatherKind(code: number): WeatherKind {
  if (code === 0) return 'clear'
  if (code === 1) return 'mostlyClear'
  if (code === 2) return 'partlyCloudy'
  if (code === 3) return 'cloudy'
  if (code === 45 || code === 48) return 'fog'
  if (code >= 51 && code <= 57) return 'drizzle'
  if (code >= 61 && code <= 67) return 'rain'
  if (code >= 80 && code <= 82) return 'showers'
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow'
  if (code >= 95) return 'thunder'
  return 'cloudy'
}

export function weatherEmoji(code: number, isDay = true): string {
  switch (weatherKind(code)) {
    case 'clear': return isDay ? '☀️' : '🌙'
    case 'mostlyClear': return isDay ? '🌤️' : '🌙'
    case 'partlyCloudy': return '⛅'
    case 'cloudy': return '☁️'
    case 'fog': return '🌫️'
    case 'drizzle': return '🌦️'
    case 'rain': return '🌧️'
    case 'showers': return '🌦️'
    case 'snow': return '❄️'
    case 'thunder': return '⛈️'
  }
}

/** Browsers often report old zone names; geocoding those finds the wrong place (e.g. a "Calcutta" in South Africa). */
const CITY_ALIASES: Record<string, string> = {
  Calcutta: 'Kolkata',
  Kiev: 'Kyiv',
  Saigon: 'Ho Chi Minh City',
  Katmandu: 'Kathmandu',
  Rangoon: 'Yangon',
  Godthab: 'Nuuk',
  Dacca: 'Dhaka',
  Thimbu: 'Thimphu',
  Ujung_Pandang: 'Makassar',
  Asmera: 'Asmara',
  Faeroe: 'Tórshavn',
  Faroe: 'Tórshavn',
}

/** A guess at a searchable city from an IANA zone, e.g. "America/New_York" → "New York". */
export function cityFromTimeZone(timeZone: string): string | null {
  if (!timeZone.includes('/') || timeZone.startsWith('Etc/')) return null
  const last = timeZone.split('/').pop()!
  return (CITY_ALIASES[last] ?? last).replace(/_/g, ' ')
}

interface GeoResult {
  name: string
  latitude: number
  longitude: number
  country?: string
  admin1?: string
}

/** The device's position via the browser's location prompt. Rejects if denied or unavailable. */
export function locateDevice(): Promise<Place> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      reject(new Error('Geolocation unavailable'))
      return
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ name: '', geo: true, latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
      reject,
      { timeout: 15_000, maximumAge: 600_000 },
    )
  })
}

export async function searchPlaces(query: string, language: string, signal?: AbortSignal): Promise<Place[]> {
  const q = query.trim()
  if (q.length < 2) return []
  const url = new URL('https://geocoding-api.open-meteo.com/v1/search')
  url.search = new URLSearchParams({ name: q, count: '6', language, format: 'json' }).toString()
  const res = await fetch(url, { signal })
  if (!res.ok) throw new Error(`Place search failed (${res.status})`)
  const body = (await res.json()) as { results?: GeoResult[] }
  return (body.results ?? []).map((r) => ({
    name: r.name,
    detail: [r.admin1, r.country].filter(Boolean).join(', ') || undefined,
    latitude: r.latitude,
    longitude: r.longitude,
  }))
}

export async function getForecast(place: Place, unit: 'c' | 'f', signal?: AbortSignal): Promise<Forecast> {
  const url = new URL('https://api.open-meteo.com/v1/forecast')
  url.search = new URLSearchParams({
    latitude: place.latitude.toFixed(4),
    longitude: place.longitude.toFixed(4),
    current: 'temperature_2m,apparent_temperature,weather_code,is_day,wind_speed_10m,relative_humidity_2m',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max',
    timezone: 'auto',
    forecast_days: '16',
    temperature_unit: unit === 'f' ? 'fahrenheit' : 'celsius',
    wind_speed_unit: unit === 'f' ? 'mph' : 'kmh',
  }).toString()
  const res = await fetch(url, { signal })
  if (!res.ok) throw new Error(`Forecast failed (${res.status})`)
  const b = await res.json()
  return {
    current: {
      temperature: b.current.temperature_2m,
      apparent: b.current.apparent_temperature,
      code: b.current.weather_code,
      isDay: b.current.is_day === 1,
      wind: b.current.wind_speed_10m,
      humidity: b.current.relative_humidity_2m,
    },
    daily: (b.daily.time as string[]).map((date, i) => ({
      date,
      code: b.daily.weather_code[i],
      max: b.daily.temperature_2m_max[i],
      min: b.daily.temperature_2m_min[i],
      precipitation: b.daily.precipitation_probability_max?.[i] ?? null,
    })),
    units: { temperature: unit === 'f' ? '°F' : '°C', wind: unit === 'f' ? 'mph' : 'km/h' },
  }
}
