<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import AppIcon from './AppIcon.vue'
import SegmentedControl from './SegmentedControl.vue'
import { resetSettings, settings, type Theme } from '@/composables/useSettings'
import { LANGUAGES, useI18n } from '@/i18n'
import { HOLIDAY_COUNTRIES } from '@/lib/holidays/countries'
import { countryName, flagEmoji, weekdayName } from '@/lib/format'
import { browserTimeZone, listTimeZones } from '@/lib/time'
import { locateDevice, searchPlaces, type Place } from '@/lib/weather'

const open = defineModel<boolean>('open', { required: true })
const { t, locale, lang } = useI18n()

const dialog = ref<HTMLDialogElement | null>(null)
let opener: Element | null = null

watch(open, (isOpen) => {
  const el = dialog.value
  if (!el) return
  if (isOpen && !el.open) {
    opener = document.activeElement
    el.showModal()
  } else if (!isOpen && el.open) {
    el.close()
  }
})

function onClose() {
  open.value = false
  if (opener instanceof HTMLElement) opener.focus()
}

// Clicks on the ::backdrop land on the dialog element itself. Require the press to start there
// too, so dragging a text selection out of an input doesn't close the drawer.
let pressedBackdrop = false
function onPointerDown(e: PointerEvent) {
  pressedBackdrop = e.target === dialog.value
}
function onBackdrop(e: MouseEvent) {
  if (pressedBackdrop && e.target === dialog.value) open.value = false
  pressedBackdrop = false
}

// ---- Timezone ----
const allZones = listTimeZones()
const zoneFilter = ref('')
const zones = computed(() => {
  const q = zoneFilter.value.trim().toLowerCase().replace(/\s+/g, '_')
  const list = q ? allZones.filter((z) => z.toLowerCase().includes(q)) : allZones
  return list.includes(settings.timeZone) ? list : [settings.timeZone, ...list]
})
const deviceZone = browserTimeZone()

// ---- Days off ----
const weekOrder = computed(() => (lang.value === 'ja' ? [0, 1, 2, 3, 4, 5, 6] : [1, 2, 3, 4, 5, 6, 0]))
function toggleDay(d: number) {
  const set = new Set(settings.weekendDays)
  if (set.has(d)) set.delete(d)
  else set.add(d)
  settings.weekendDays = [...set].sort()
}
const presets = [
  { key: 'satSun', days: [0, 6] },
  { key: 'friSat', days: [5, 6] },
  { key: 'sun', days: [0] },
] as const
const samePreset = (days: readonly number[]) =>
  days.length === settings.weekendDays.length && days.every((d) => settings.weekendDays.includes(d))

const countries = computed(() =>
  HOLIDAY_COUNTRIES.map((code) => ({ code, name: countryName(code, locale.value) }))
    .sort((a, b) => a.name.localeCompare(b.name, locale.value))
    .map(({ code, name }) => ({ code, label: `${flagEmoji(code)} ${name}` })),
)

// ---- Location ----
const placeQuery = ref('')
const placeResults = ref<Place[]>([])
const placeError = ref('')
const locating = ref(false)
let searchTimer: ReturnType<typeof setTimeout> | undefined
let searchCtrl: AbortController | undefined

watch(placeQuery, (q) => {
  clearTimeout(searchTimer)
  searchCtrl?.abort()
  if (q.trim().length < 2) {
    placeResults.value = []
    return
  }
  searchTimer = setTimeout(async () => {
    const ctrl = (searchCtrl = new AbortController())
    try {
      placeResults.value = await searchPlaces(q, lang.value, ctrl.signal)
    } catch {
      if (!ctrl.signal.aborted) placeResults.value = []
    }
  }, 300)
})

onBeforeUnmount(() => {
  clearTimeout(searchTimer)
  searchCtrl?.abort()
})

function choosePlace(p: Place | null) {
  settings.place = p
  placeQuery.value = ''
  placeResults.value = []
  placeError.value = ''
}

async function useMyLocation() {
  locating.value = true
  placeError.value = ''
  try {
    choosePlace(await locateDevice())
  } catch {
    placeError.value = t('settings.locationDenied')
  } finally {
    locating.value = false
  }
}

// ---- Segmented options ----
const languageOptions = LANGUAGES.map((l) => ({ value: l.code, label: l.label, lang: l.code }))
const clockOptions = computed(() => [
  { value: true, label: t('settings.clock12') },
  { value: false, label: t('settings.clock24') },
])
const unitOptions = [
  { value: 'c' as const, label: '°C' },
  { value: 'f' as const, label: '°F' },
]
const themeOptions = computed(() =>
  (['auto', 'light', 'dark'] as const satisfies readonly Theme[]).map((value) => ({
    value,
    label: t(`settings.themes.${value}`),
    icon: ({ auto: 'auto', light: 'sun', dark: 'moon' } as const)[value],
  })),
)
</script>

<template>
  <dialog ref="dialog" class="drawer" aria-labelledby="settings-title" @close="onClose" @pointerdown="onPointerDown" @click="onBackdrop">
    <div class="panel">
      <header>
        <h2 id="settings-title">{{ t('settings.title') }}</h2>
        <button class="btn icon-btn" type="button" :aria-label="t('settings.close')" @click="open = false">
          <AppIcon name="close" />
        </button>
      </header>

      <div class="body">
        <!-- General -->
        <fieldset>
          <legend>{{ t('settings.general') }}</legend>

          <div class="field">
            <span class="label" id="lang-label">{{ t('settings.language') }}</span>
            <SegmentedControl v-model="settings.language" labelledby="lang-label" :options="languageOptions" />
          </div>

          <div class="field">
            <label class="label" for="tz-filter">{{ t('settings.timezone') }}</label>
            <div class="search">
              <AppIcon name="search" />
              <input id="tz-filter" v-model="zoneFilter" type="search" :placeholder="t('settings.timezoneSearch')" autocomplete="off" />
            </div>
            <select v-model="settings.timeZone" :aria-label="t('settings.timezone')">
              <option v-for="z in zones" :key="z" :value="z">{{ z.replace(/_/g, ' ') }}</option>
            </select>
            <button v-if="settings.timeZone !== deviceZone" class="link" type="button" @click="settings.timeZone = deviceZone">
              {{ t('settings.useDevice') }} ({{ deviceZone.replace(/_/g, ' ') }})
            </button>
          </div>

          <div class="field">
            <span class="label" id="clock-label">{{ t('settings.clock') }}</span>
            <SegmentedControl v-model="settings.hour12" labelledby="clock-label" :options="clockOptions" />
          </div>
        </fieldset>

        <!-- Days off -->
        <fieldset>
          <legend>{{ t('settings.daysOff') }}</legend>

          <div class="field">
            <span class="label" id="days-label">{{ t('settings.weekendDays') }}</span>
            <div class="days" role="group" aria-labelledby="days-label">
              <button
                v-for="d in weekOrder"
                :key="d"
                type="button"
                :aria-pressed="settings.weekendDays.includes(d)"
                :title="weekdayName(d, locale, 'long')"
                @click="toggleDay(d)"
              >
                {{ weekdayName(d, locale, 'short') }}
              </button>
            </div>
            <div class="presets">
              <button
                v-for="p in presets"
                :key="p.key"
                class="btn chip"
                type="button"
                :class="{ active: samePreset(p.days) }"
                @click="settings.weekendDays = [...p.days]"
              >
                {{ t(`settings.presets.${p.key}`) }}
              </button>
            </div>
          </div>

          <div class="field">
            <label class="label" for="country">{{ t('settings.holidayCountry') }}</label>
            <select id="country" v-model="settings.holidayCountry">
              <option value="none">🚫 {{ t('settings.noHolidays') }}</option>
              <option v-for="c in countries" :key="c.code" :value="c.code">{{ c.label }}</option>
            </select>
          </div>

          <label class="switch" :class="{ disabled: settings.holidayCountry === 'none' }">
            <input v-model="settings.countHolidays" type="checkbox" role="switch" :disabled="settings.holidayCountry === 'none'" />
            <span class="track" aria-hidden="true" />
            {{ t('settings.countHolidays') }}
          </label>
        </fieldset>

        <!-- Weather -->
        <fieldset>
          <legend>{{ t('settings.weather') }}</legend>

          <div class="field">
            <label class="label" for="place">{{ t('settings.location') }}</label>
            <div class="current-place">
              <AppIcon name="pin" />
              <span>{{ settings.place ? (settings.place.geo ? t('settings.myLocation') : settings.place.name) : t('settings.locationAuto') }}</span>
              <button v-if="settings.place" class="link" type="button" @click="choosePlace(null)">{{ t('settings.locationAuto') }}</button>
            </div>
            <div class="search">
              <AppIcon name="search" />
              <input id="place" v-model="placeQuery" type="search" :placeholder="t('settings.locationSearch')" autocomplete="off" />
            </div>
            <ul v-if="placeResults.length" class="results">
              <li v-for="p in placeResults" :key="`${p.latitude},${p.longitude}`">
                <button type="button" @click="choosePlace(p)">
                  <strong>{{ p.name }}</strong>
                  <span v-if="p.detail" class="faint">{{ p.detail }}</span>
                </button>
              </li>
            </ul>
            <button class="btn" type="button" :disabled="locating" @click="useMyLocation">
              <AppIcon name="locate" /> {{ locating ? t('settings.locating') : t('settings.useMyLocation') }}
            </button>
            <p v-if="placeError" class="error" role="alert">{{ placeError }}</p>
          </div>

          <div class="field">
            <span class="label" id="unit-label">{{ t('settings.unit') }}</span>
            <SegmentedControl v-model="settings.unit" labelledby="unit-label" :options="unitOptions" />
          </div>
        </fieldset>

        <!-- Appearance -->
        <fieldset>
          <legend>{{ t('settings.appearance') }}</legend>
          <div class="field">
            <span class="label" id="theme-label">{{ t('settings.theme') }}</span>
            <SegmentedControl v-model="settings.theme" labelledby="theme-label" :options="themeOptions" />
          </div>
          <label class="switch">
            <input v-model="settings.particles" type="checkbox" role="switch" />
            <span class="track" aria-hidden="true" />
            {{ t('settings.particles') }}
          </label>
        </fieldset>
      </div>

      <footer>
        <span class="faint"><AppIcon name="check" /> {{ t('settings.saved') }}</span>
        <button class="btn" type="button" @click="resetSettings">{{ t('settings.reset') }}</button>
      </footer>
    </div>
  </dialog>
</template>

<style scoped>
.drawer {
  margin: 0 0 0 auto;
  padding: 0;
  width: min(440px, 100vw);
  max-width: 100vw;
  height: 100dvh;
  max-height: 100dvh;
  border: none;
  border-left: 1px solid var(--border);
  background: var(--drawer-bg);
  color: var(--text);
  backdrop-filter: blur(24px);
  -webkit-backdrop-filter: blur(24px);
  box-shadow: -30px 0 80px -30px rgba(0, 0, 0, 0.5);
}

.drawer[open] {
  animation: slide-in 0.35s var(--ease);
}

.drawer::backdrop {
  background: rgba(5, 4, 20, 0.45);
  backdrop-filter: blur(2px);
  animation: fade-in 0.3s ease;
}

@keyframes slide-in {
  from {
    transform: translateX(100%);
  }
}

@keyframes fade-in {
  from {
    opacity: 0;
  }
}

.panel {
  display: flex;
  flex-direction: column;
  height: 100%;
}

header,
footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 18px 22px;
  border-bottom: 1px solid var(--border);
}

footer {
  border-top: 1px solid var(--border);
  border-bottom: none;
  font-size: 0.82rem;
}

footer .faint {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

h2 {
  margin: 0;
  font-size: 1.2rem;
}

.body {
  flex: 1;
  overflow-y: auto;
  padding: 8px 22px 24px;
  overscroll-behavior: contain;
}

fieldset {
  margin: 0;
  padding: 18px 0;
  border: none;
  border-bottom: 1px solid var(--border);
  display: grid;
  gap: 18px;
}

fieldset:last-child {
  border-bottom: none;
}

legend {
  float: left;
  width: 100%;
  margin-bottom: 2px;
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--accent);
}

.field {
  display: grid;
  gap: 8px;
}

.label {
  font-size: 0.88rem;
  font-weight: 600;
}

select,
.search input {
  width: 100%;
  min-height: 42px;
  padding: 0 12px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border);
  background: var(--surface-strong);
}

select option {
  background: var(--bg);
  color: var(--text);
}

.search {
  position: relative;
}

.search .icon {
  position: absolute;
  left: 12px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--text-faint);
  pointer-events: none;
}

.search input {
  padding-left: 38px;
}

.days button {
  flex: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 34px;
  border: none;
  border-radius: 999px;
  background: transparent;
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--text-muted);
  cursor: pointer;
  transition: background 0.2s, color 0.2s;
}

.days {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 6px;
}

.days button {
  min-height: 44px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border);
  background: var(--surface);
}

.days button[aria-pressed='true'] {
  background: linear-gradient(135deg, var(--accent), var(--accent-2));
  border-color: transparent;
  color: var(--accent-contrast);
}

.presets {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.chip {
  min-height: 30px;
  font-size: 0.78rem;
}

.chip.active {
  border-color: var(--accent);
  color: var(--accent);
}

.switch {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 0.9rem;
  cursor: pointer;
}

.switch.disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.switch input {
  position: absolute;
  opacity: 0;
  pointer-events: none;
}

.track {
  position: relative;
  width: 44px;
  height: 26px;
  flex: none;
  border-radius: 999px;
  background: var(--surface-hover);
  border: 1px solid var(--border-strong);
  transition: background 0.2s;
}

.track::after {
  content: '';
  position: absolute;
  top: 2px;
  left: 2px;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: #fff;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.3);
  transition: transform 0.25s var(--ease);
}

.switch input:checked + .track {
  background: var(--success);
  border-color: transparent;
}

.switch input:checked + .track::after {
  transform: translateX(18px);
}

.switch input:focus-visible + .track {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.link {
  justify-self: start;
  padding: 0;
  border: none;
  background: none;
  font-size: 0.82rem;
  color: var(--accent);
  cursor: pointer;
  text-decoration: underline;
  text-underline-offset: 3px;
}

.current-place {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.9rem;
}

.current-place .link {
  margin-left: auto;
}

.results {
  display: grid;
  gap: 4px;
  margin: 0;
  padding: 4px;
  list-style: none;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border);
  background: var(--surface);
}

.results button {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  width: 100%;
  padding: 8px 10px;
  border: none;
  border-radius: 8px;
  background: none;
  text-align: left;
  cursor: pointer;
}

.results button:hover,
.results button:focus-visible {
  background: var(--surface-hover);
}

.results .faint {
  font-size: 0.78rem;
}

.error {
  margin: 0;
  font-size: 0.82rem;
  color: var(--danger);
}
</style>
