import { onScopeDispose, readonly, ref } from 'vue'

const now = ref(Date.now())
let subscribers = 0
let timer: ReturnType<typeof setTimeout> | undefined

function tick() {
  now.value = Date.now()
  // Re-align to the next whole second so the clock never drifts or skips.
  timer = setTimeout(tick, 1000 - (now.value % 1000) + 5)
}

function onVisible() {
  if (document.visibilityState === 'visible') {
    clearTimeout(timer)
    tick()
  }
}

/** A shared, second-accurate clock. One timer no matter how many components use it. */
export function useNow() {
  if (subscribers++ === 0) {
    tick()
    document.addEventListener('visibilitychange', onVisible)
  }
  onScopeDispose(() => {
    if (--subscribers === 0) {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  })
  return readonly(now)
}
