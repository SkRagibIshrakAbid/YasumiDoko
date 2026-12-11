import { computed, ref, shallowRef, watch, type Ref } from 'vue'
import { getHolidays, type Holiday } from '@/lib/holidays'
import { settings } from './useSettings'
import type { DateKey } from '@/lib/time'

/**
 * Holidays for last year, this year and next year in the chosen country, so that
 * countdowns and day-off stretches work across New Year.
 */
export function useHolidays(year: Ref<number>) {
  const list = shallowRef<Holiday[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)
  let controller: AbortController | undefined

  async function load() {
    controller?.abort()
    const ctrl = (controller = new AbortController())
    const country = settings.holidayCountry
    const y = year.value
    error.value = null
    if (country === 'none') {
      list.value = []
      loading.value = false
      return
    }
    loading.value = true
    const results = await Promise.allSettled([y - 1, y, y + 1].map((yr) => getHolidays(country, yr, ctrl.signal)))
    if (ctrl.signal.aborted) return
    const ok = results.flatMap((r) => (r.status === 'fulfilled' ? r.value : []))
    if (results.some((r) => r.status === 'rejected')) error.value = 'load-failed'
    list.value = ok
    loading.value = false
  }

  watch([() => settings.holidayCountry, year], load, { immediate: true })

  const map = computed(() => new Map<DateKey, Holiday>(list.value.map((h) => [h.date, h])))
  return { list, map, loading, error, reload: load }
}
