import { onScopeDispose, ref, shallowRef, watch } from 'vue'
import { cityFromTimeZone, getForecast, searchPlaces, type Forecast, type Place } from '@/lib/weather'
import { settings } from './useSettings'

const REFRESH_MS = 30 * 60 * 1000

export function useWeather() {
  const forecast = shallowRef<Forecast | null>(null)
  const place = shallowRef<Place | null>(null)
  const loading = ref(false)
  const error = ref(false)
  let controller: AbortController | undefined

  async function resolvePlace(signal: AbortSignal): Promise<Place | null> {
    if (settings.place) return settings.place
    const city = cityFromTimeZone(settings.timeZone)
    if (!city) return null
    const [first] = await searchPlaces(city, settings.language, signal)
    return first ?? null
  }

  async function load() {
    controller?.abort()
    const ctrl = (controller = new AbortController())
    loading.value = true
    error.value = false
    try {
      const p = await resolvePlace(ctrl.signal)
      if (ctrl.signal.aborted) return
      place.value = p
      forecast.value = p ? await getForecast(p, settings.unit, ctrl.signal) : null
    } catch (e) {
      if (ctrl.signal.aborted) return
      console.warn('[weather]', e)
      error.value = true
    } finally {
      if (!ctrl.signal.aborted) loading.value = false
    }
  }

  watch(
    () => [settings.place, settings.timeZone, settings.unit, settings.language],
    load,
    { immediate: true, deep: true },
  )

  const timer = setInterval(() => {
    if (document.visibilityState === 'visible') load()
  }, REFRESH_MS)
  onScopeDispose(() => {
    clearInterval(timer)
    controller?.abort()
  })

  return { forecast, place, loading, error, reload: load }
}
