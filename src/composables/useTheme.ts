import { computed, onScopeDispose, ref, watchEffect } from 'vue'
import { settings, type Theme } from './useSettings'

export function useTheme() {
  const media = window.matchMedia('(prefers-color-scheme: light)')
  const systemLight = ref(media.matches)
  const onChange = (e: MediaQueryListEvent) => (systemLight.value = e.matches)
  media.addEventListener('change', onChange)
  onScopeDispose(() => media.removeEventListener('change', onChange))

  const effective = computed<'light' | 'dark'>(() =>
    settings.theme === 'auto' ? (systemLight.value ? 'light' : 'dark') : settings.theme,
  )

  watchEffect(() => {
    document.documentElement.dataset.theme = effective.value
    document.documentElement.style.colorScheme = effective.value
  })

  function cycle() {
    const order: Theme[] = ['auto', 'light', 'dark']
    settings.theme = order[(order.indexOf(settings.theme) + 1) % order.length]!
  }

  return { effective, cycle }
}

export function useReducedMotion() {
  const media = window.matchMedia('(prefers-reduced-motion: reduce)')
  const reduced = ref(media.matches)
  const onChange = (e: MediaQueryListEvent) => (reduced.value = e.matches)
  media.addEventListener('change', onChange)
  onScopeDispose(() => media.removeEventListener('change', onChange))
  return reduced
}
