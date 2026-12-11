<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from './AppIcon.vue'
import { useWeather } from '@/composables/useWeather'
import { useI18n } from '@/i18n'
import { formatDay } from '@/lib/format'
import { weatherEmoji, weatherKind } from '@/lib/weather'
import type { DateKey } from '@/lib/time'

const props = defineProps<{ offDays: DateKey[] }>()
const { t, locale } = useI18n()
const { forecast, place, loading, error, reload } = useWeather()

const offForecast = computed(() => {
  const days = new Set(props.offDays)
  return (forecast.value?.daily ?? []).filter((d) => days.has(d.date)).slice(0, 6)
})

const round = (n: number) => Math.round(n)
</script>

<template>
  <section class="card weather" aria-labelledby="weather-title" :aria-busy="loading">
    <h2 id="weather-title" class="card-title">
      <AppIcon name="cloud" /> {{ t('weather.title') }}
      <span v-if="place" class="place"><AppIcon name="pin" /> {{ place.geo ? t('settings.myLocation') : place.name }}</span>
    </h2>

    <div v-if="loading && !forecast" class="loading" :aria-label="t('weather.loading')">
      <div class="skeleton" style="height: 64px; width: 60%" />
      <div class="skeleton" style="height: 16px; width: 80%" />
      <div class="skeleton" style="height: 90px" />
    </div>

    <div v-else-if="error && !forecast" class="state">
      <p class="muted">{{ t('weather.error') }}</p>
      <button class="btn" type="button" @click="reload"><AppIcon name="refresh" /> {{ t('weather.retry') }}</button>
    </div>

    <p v-else-if="!forecast" class="muted state">{{ t('weather.noPlace') }}</p>

    <template v-else>
      <div class="now">
        <span class="big-emoji" aria-hidden="true">{{ weatherEmoji(forecast.current.code, forecast.current.isDay) }}</span>
        <div>
          <div class="temp tabular">{{ round(forecast.current.temperature) }}{{ forecast.units.temperature }}</div>
          <div class="kind">{{ t(`weather.kind.${weatherKind(forecast.current.code)}`) }}</div>
        </div>
      </div>
      <ul class="facts muted">
        <li>{{ t('weather.feelsLike', { t: `${round(forecast.current.apparent)}${forecast.units.temperature}` }) }}</li>
        <li>{{ t('weather.wind', { v: `${round(forecast.current.wind)} ${forecast.units.wind}` }) }}</li>
        <li>{{ t('weather.humidity', { v: round(forecast.current.humidity) }) }}</li>
      </ul>

      <h3 class="sub">{{ t('weather.forDaysOff') }}</h3>
      <ul v-if="offForecast.length" class="days">
        <li v-for="d in offForecast" :key="d.date">
          <span class="d">{{ formatDay(d.date, locale, { weekday: 'short', month: 'short', day: 'numeric' }) }}</span>
          <span class="e" :title="t(`weather.kind.${weatherKind(d.code)}`)">{{ weatherEmoji(d.code) }}</span>
          <span class="tabular t">
            <strong>{{ round(d.max) }}°</strong> <span class="faint">{{ round(d.min) }}°</span>
          </span>
          <span v-if="d.precipitation !== null" class="tabular r faint">💧{{ d.precipitation }}%</span>
        </li>
      </ul>
      <p v-else class="faint">{{ t('weather.noDaysOff') }}</p>
    </template>
  </section>
</template>

<style scoped>
.place {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-left: auto;
  text-transform: none;
  letter-spacing: 0;
  font-weight: 550;
  max-width: 55%;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.place .icon {
  width: 14px;
  height: 14px;
}

.loading {
  display: grid;
  gap: 12px;
}

.state {
  display: grid;
  justify-items: start;
  gap: 8px;
}

.now {
  display: flex;
  align-items: center;
  gap: 16px;
}

.big-emoji {
  font-size: 3.4rem;
  line-height: 1;
  filter: drop-shadow(0 6px 14px rgba(0, 0, 0, 0.25));
}

.temp {
  font-size: 2.6rem;
  font-weight: 750;
  letter-spacing: -0.03em;
  line-height: 1;
}

.kind {
  font-weight: 600;
  color: var(--text-muted);
}

.facts {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 14px;
  margin: 12px 0 18px;
  padding: 0;
  list-style: none;
  font-size: 0.85rem;
}

.sub {
  margin: 0 0 8px;
  font-size: 0.78rem;
  font-weight: 650;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--text-muted);
}

.days {
  display: grid;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.days li {
  display: grid;
  grid-template-columns: 1fr auto auto auto;
  align-items: center;
  gap: 12px;
  padding: 8px 12px;
  border-radius: var(--radius-sm);
  background: var(--surface-strong);
  font-size: 0.9rem;
}

.d {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.e {
  font-size: 1.2rem;
}

.r {
  font-size: 0.78rem;
  min-width: 4.2em;
  text-align: right;
}
</style>
