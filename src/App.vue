<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useTemplateRef, watch, watchEffect } from 'vue'
import AppHeader from './components/AppHeader.vue'
import AppFooter from './components/AppFooter.vue'
import ConfettiBurst from './components/ConfettiBurst.vue'
import CountdownHero from './components/CountdownHero.vue'
import HolidaysCard from './components/HolidaysCard.vue'
import ParticleField from './components/ParticleField.vue'
import QuoteCard from './components/QuoteCard.vue'
import SettingsDrawer from './components/SettingsDrawer.vue'
import WeatherCard from './components/WeatherCard.vue'
import { useHolidays } from './composables/useHolidays'
import { useNow } from './composables/useNow'
import { settings } from './composables/useSettings'
import { useTheme } from './composables/useTheme'
import { useI18n } from './i18n'
import { addDays, parseKey, splitDuration, todayKey } from './lib/time'
import { locateDevice } from './lib/weather'
import { computeStatus, isOff, nextLongWeekend, type OffDayRules } from './lib/weekend'

const { t, lang } = useI18n()
const now = useNow()
const theme = useTheme()

// `today` only changes at midnight, so everything derived from it recomputes once a day, not every second.
const today = computed(() => todayKey(now.value, settings.timeZone))
const year = computed(() => parseKey(today.value).year)
const holidays = useHolidays(year)

const rules = computed<OffDayRules>(() => ({
  weekendDays: settings.weekendDays,
  holidays: holidays.map.value,
  countHolidays: settings.countHolidays,
}))

const status = computed(() => computeStatus(now.value, settings.timeZone, rules.value))
const longWeekend = computed(() => nextLongWeekend(today.value, rules.value))
const offDays = computed(() =>
  Array.from({ length: 16 }, (_, i) => addDays(today.value, i)).filter((k) => isOff(k, rules.value)),
)

const settingsOpen = ref(false)
const confetti = useTemplateRef('confetti')
const quote = useTemplateRef('quote')

// ---- Document chrome ----
watchEffect(() => {
  document.documentElement.lang = lang.value
})

watchEffect(() => {
  const s = status.value
  if (s.kind === 'never') {
    document.title = 'YasumiDoko'
    return
  }
  const d = splitDuration(s.target - now.value)
  const left = d.days > 0 ? t('countdown.titleDays', { d: d.days, h: d.hours }) : t('countdown.titleHours', { h: d.hours, m: d.minutes })
  document.title = s.kind === 'off' ? `🎉 ${t('countdown.itsTheWeekend')} · YasumiDoko` : `${left} · YasumiDoko`
})

// ---- Celebrations ----
function celebrate() {
  confetti.value?.fire()
}

/** Confetti at most once per day off per browser session. */
function celebrateOnce() {
  const key = `yasumidoko:celebrated:${today.value}`
  try {
    if (sessionStorage.getItem(key)) return
    sessionStorage.setItem(key, '1')
  } catch {
    /* storage blocked: celebrate anyway */
  }
  setTimeout(celebrate, 400)
}

// Wait for the first holiday load so a holiday that is already today isn't mistaken for
// "the weekend just started". After that, celebrate when the day off begins (or on arrival).
const holidaysReady = ref(false)
watch(
  holidays.loading,
  (loading) => {
    if (!loading) holidaysReady.value = true
  },
  { immediate: true, flush: 'sync' },
)
watch(
  [() => status.value.kind, holidaysReady],
  ([kind, ready]) => {
    if (ready && kind === 'off') celebrateOnce()
  },
  { immediate: true },
)

// ---- Online / offline ----
const online = ref(navigator.onLine)
const setOnline = () => (online.value = navigator.onLine)

// ---- Keyboard shortcuts ----
function onKey(e: KeyboardEvent) {
  if (e.metaKey || e.ctrlKey || e.altKey || settingsOpen.value) return
  const target = e.target as HTMLElement | null
  if (target?.closest('input, textarea, select, [contenteditable]')) return
  if (e.key === ',') settingsOpen.value = true
  else if (e.key === 't' || e.key === 'T') theme.cycle()
  else if (e.key === 'q' || e.key === 'Q') quote.value?.next()
}

onMounted(() => {
  window.addEventListener('keydown', onKey)
  window.addEventListener('online', setOnline)
  window.addEventListener('offline', setOnline)

  // First visit: ask for the device location once so the weather is local from the start.
  // If the user declines, the weather keeps using the timezone's city.
  if (!settings.locationAsked && !settings.place) {
    settings.locationAsked = true
    locateDevice()
      .then((place) => {
        if (!settings.place) settings.place = place
      })
      .catch(() => {})
  }
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey)
  window.removeEventListener('online', setOnline)
  window.removeEventListener('offline', setOnline)
})
</script>

<template>
  <ParticleField v-if="settings.particles" :theme="theme.effective.value" />
  <ConfettiBurst ref="confetti" />

  <div class="shell">
    <AppHeader :now="now" :online="online" @settings="settingsOpen = true" @theme="theme.cycle" />

    <main class="grid">
      <CountdownHero
        class="span-all"
        :status="status"
        :now="now"
        :rules="rules"
        @celebrate="celebrate"
        @settings="settingsOpen = true"
      />
      <WeatherCard :off-days="offDays" />
      <HolidaysCard
        :holidays="holidays.list.value"
        :today="today"
        :loading="holidays.loading.value"
        :error="holidays.error.value"
        :long-weekend="longWeekend"
        @settings="settingsOpen = true"
        @retry="holidays.reload"
      />
      <QuoteCard ref="quote" :today="today" />
    </main>

    <AppFooter />
  </div>

  <SettingsDrawer v-model:open="settingsOpen" />
</template>

<style scoped>
.shell {
  width: min(1160px, 100% - 32px);
  margin-inline: auto;
  padding-bottom: env(safe-area-inset-bottom);
}

.grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--gap);
  margin-top: 18px;
}

.span-all {
  grid-column: 1 / -1;
}

@media (max-width: 1000px) {
  .grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .grid > :last-child {
    grid-column: 1 / -1;
  }
}

@media (max-width: 680px) {
  .grid {
    grid-template-columns: minmax(0, 1fr);
  }
}

.grid > * {
  animation: rise 0.6s var(--ease) both;
}

.grid > :nth-child(2) {
  animation-delay: 0.08s;
}

.grid > :nth-child(3) {
  animation-delay: 0.16s;
}

.grid > :nth-child(4) {
  animation-delay: 0.24s;
}

@keyframes rise {
  from {
    opacity: 0;
    transform: translateY(14px);
  }
}
</style>
