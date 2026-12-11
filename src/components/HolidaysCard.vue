<script setup lang="ts">
import { computed, ref } from 'vue'
import AppIcon from './AppIcon.vue'
import { settings } from '@/composables/useSettings'
import { useI18n } from '@/i18n'
import { countryName, flagEmoji, formatDay } from '@/lib/format'
import { addDays, diffDays, type DateKey } from '@/lib/time'
import type { Holiday } from '@/lib/holidays'
import type { OffStretch } from '@/lib/weekend'

const props = defineProps<{
  holidays: Holiday[]
  today: DateKey
  loading: boolean
  error: string | null
  longWeekend: OffStretch | null
}>()
const emit = defineEmits<{ settings: []; retry: [] }>()
const { t, locale, lang } = useI18n()

const expanded = ref(false)
const name = (h: Holiday) => (lang.value === 'en' ? h.name : h.localName)

const todays = computed(() => props.holidays.find((h) => h.date === props.today) ?? null)
const upcoming = computed(() => {
  const horizon = addDays(props.today, 366)
  return props.holidays.filter((h) => h.date > props.today && h.date <= horizon)
})
const visible = computed(() => (expanded.value ? upcoming.value : upcoming.value.slice(0, 5)))

function relative(date: DateKey) {
  const n = diffDays(props.today, date)
  return n === 0 ? t('holidays.today') : n === 1 ? t('holidays.inOne') : t('holidays.in', { n })
}

const country = computed(() =>
  settings.holidayCountry === 'none' ? null : `${flagEmoji(settings.holidayCountry)} ${countryName(settings.holidayCountry, locale.value)}`,
)
const fmt = (key: DateKey) => formatDay(key, locale.value, { weekday: 'short', month: 'short', day: 'numeric' })
</script>

<template>
  <section class="card holidays" aria-labelledby="holidays-title" :aria-busy="loading">
    <h2 id="holidays-title" class="card-title">
      <AppIcon name="calendar" /> {{ t('holidays.title') }}
      <span v-if="country" class="country">{{ country }}</span>
    </h2>

    <div v-if="!country" class="state">
      <p class="muted">{{ t('holidays.disabled') }}</p>
      <button class="btn" type="button" @click="emit('settings')"><AppIcon name="settings" /> {{ t('app.settings') }}</button>
    </div>

    <div v-else-if="loading && !holidays.length" class="list">
      <div v-for="i in 4" :key="i" class="skeleton" style="height: 44px" />
    </div>

    <div v-else-if="error && !holidays.length" class="state">
      <p class="muted">{{ t('holidays.error') }}</p>
      <button class="btn" type="button" @click="emit('retry')"><AppIcon name="refresh" /> {{ t('weather.retry') }}</button>
    </div>

    <template v-else>
      <p v-if="todays" class="today-banner">🎌 {{ t('holidays.todayIs', { name: name(todays) }) }}</p>

      <div v-if="longWeekend" class="long">
        <span class="faint">{{ t('holidays.nextLong') }}</span>
        <strong>{{ fmt(longWeekend.start) }} – {{ fmt(longWeekend.end) }}</strong>
        <span class="pill">{{ t('holidays.days', { n: longWeekend.length }) }}</span>
      </div>

      <ol v-if="visible.length" class="list">
        <li v-for="h in visible" :key="h.date">
          <span class="date">
            <span class="m">{{ formatDay(h.date, locale, { month: 'short' }) }}</span>
            <span class="dd tabular">{{ Number(h.date.slice(8, 10)) }}</span>
          </span>
          <span class="name">
            <strong>{{ name(h) }}</strong>
            <span class="faint">{{ formatDay(h.date, locale, { weekday: 'long' }) }} · {{ relative(h.date) }}</span>
          </span>
        </li>
      </ol>
      <p v-else class="muted">{{ t('holidays.none') }}</p>

      <button v-if="upcoming.length > 5" class="btn more" type="button" :aria-expanded="expanded" @click="expanded = !expanded">
        {{ expanded ? t('holidays.showLess') : `${t('holidays.showAll')} (${upcoming.length})` }}
      </button>
    </template>
  </section>
</template>

<style scoped>
.country {
  margin-left: auto;
  text-transform: none;
  letter-spacing: 0;
  font-weight: 550;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 55%;
}

.state {
  display: grid;
  justify-items: start;
  gap: 8px;
}

.today-banner {
  margin: 0 0 14px;
  padding: 10px 14px;
  border-radius: var(--radius-sm);
  background: color-mix(in srgb, var(--holiday) 18%, transparent);
  color: var(--holiday);
  font-weight: 650;
}

.long {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 10px;
  margin-bottom: 14px;
  padding: 12px 14px;
  border-radius: var(--radius-sm);
  background: linear-gradient(135deg, color-mix(in srgb, var(--accent) 22%, transparent), color-mix(in srgb, var(--accent-2) 14%, transparent));
  border: 1px solid color-mix(in srgb, var(--accent) 35%, transparent);
  font-size: 0.9rem;
}

.long .faint {
  width: 100%;
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.pill {
  margin-left: auto;
  padding: 2px 10px;
  border-radius: 999px;
  background: var(--accent);
  color: var(--accent-contrast);
  font-size: 0.78rem;
  font-weight: 700;
}

.list {
  display: grid;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.list li {
  display: flex;
  align-items: center;
  gap: 12px;
}

.date {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 46px;
  height: 46px;
  flex: none;
  border-radius: 12px;
  background: var(--surface-strong);
  border: 1px solid var(--border);
  line-height: 1.05;
}

.m {
  font-size: 0.62rem;
  font-weight: 700;
  text-transform: uppercase;
  color: var(--holiday);
}

.dd {
  font-size: 1.1rem;
  font-weight: 750;
}

.name {
  display: flex;
  flex-direction: column;
  min-width: 0;
  font-size: 0.9rem;
}

.name strong {
  font-weight: 600;
}

.name .faint {
  font-size: 0.78rem;
}

.more {
  margin-top: 12px;
}
</style>
