<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from './AppIcon.vue'
import WeekStrip from './WeekStrip.vue'
import { useI18n } from '@/i18n'
import { formatDay } from '@/lib/format'
import { splitDuration } from '@/lib/time'
import type { OffDayRules, WeekendStatus } from '@/lib/weekend'

const props = defineProps<{ status: WeekendStatus; now: number; rules: OffDayRules }>()
const emit = defineEmits<{ celebrate: []; settings: [] }>()
const { t, locale, lang } = useI18n()

const holidayLabel = (h: { name: string; localName: string }) => (lang.value === 'en' ? h.name : h.localName)

const remaining = computed(() => (props.status.kind === 'never' ? null : splitDuration(props.status.target - props.now)))

/** A full year or more off means every weekday is ticked — no countdown makes sense. */
const everyDay = computed(() => props.status.kind === 'off' && props.status.current.length >= 365)

const units = computed(() => {
  const r = remaining.value
  if (!r) return []
  return [
    { key: 'days', value: r.days, label: t('countdown.units.days') },
    { key: 'hours', value: r.hours, label: t('countdown.units.hours') },
    { key: 'minutes', value: r.minutes, label: t('countdown.units.minutes') },
    { key: 'seconds', value: r.seconds, label: t('countdown.units.seconds') },
  ]
})

const headline = computed(() => {
  const s = props.status
  if (s.kind === 'never') return t('countdown.never')
  if (s.kind === 'working') return t('countdown.nextDayOff')
  if (s.reason.kind === 'holiday') return holidayLabel(s.reason.holiday)
  return t('countdown.itsTheWeekend')
})

const eyebrow = computed(() => {
  const s = props.status
  if (s.kind === 'off') return s.reason.kind === 'holiday' ? t('countdown.itsAHoliday') : t('countdown.endsIn')
  if (s.kind === 'working') return s.daysUntil === 1 ? t('countdown.tomorrow') : t('countdown.daysToGo', { n: s.daysUntil })
  return ''
})

const stretch = computed(() => {
  const s = props.status
  if (s.kind === 'never') return null
  const st = s.kind === 'working' ? s.next : s.current
  const dateOpts: Intl.DateTimeFormatOptions = { weekday: 'short', month: 'short', day: 'numeric' }
  const range =
    st.length === 1 ? formatDay(st.start, locale.value, dateOpts) : `${formatDay(st.start, locale.value, dateOpts)} – ${formatDay(st.end, locale.value, dateOpts)}`
  return {
    range,
    length: st.length,
    holidays: st.holidays.map(holidayLabel),
  }
})

const progress = computed(() => (props.status.kind === 'never' ? 0 : Math.round(props.status.progress * 1000) / 10))
</script>

<template>
  <section class="card hero" :class="status.kind" aria-labelledby="hero-title">
    <div class="glow" aria-hidden="true" />

    <template v-if="status.kind === 'never'">
      <h1 id="hero-title" class="headline">{{ headline }}</h1>
      <p class="muted">{{ t('countdown.neverHint') }}</p>
      <button class="btn btn-primary" type="button" @click="emit('settings')">
        <AppIcon name="settings" /> {{ t('app.settings') }}
      </button>
    </template>

    <template v-else-if="everyDay">
      <p class="eyebrow">{{ t('countdown.itsTheWeekend') }}</p>
      <h1 id="hero-title" class="headline">{{ t('countdown.everyDay') }}</h1>
    </template>

    <template v-else>
      <div class="top">
        <div>
          <p class="eyebrow">{{ eyebrow }}</p>
          <h1 id="hero-title" class="headline">{{ headline }}</h1>
          <p v-if="status.kind === 'off' && status.reason.kind === 'holiday'" class="muted sub">{{ t('countdown.endsIn') }}</p>
        </div>
        <div v-if="stretch" class="stretch">
          <span class="chip">
            <AppIcon name="calendar" />
            {{ stretch.range }}
          </span>
          <span v-if="stretch.length > 1" class="chip accent">{{ t('countdown.longWeekend', { n: stretch.length }) }}</span>
          <span v-for="h in stretch.holidays" :key="h" class="chip holiday">🎌 {{ h }}</span>
        </div>
      </div>

      <div class="digits" role="timer" :aria-label="`${headline}: ${units.map((u) => `${u.value} ${u.label}`).join(', ')}`">
        <div v-for="u in units" :key="u.key" class="unit">
          <div class="value tabular" aria-hidden="true">
            {{ String(u.value).padStart(2, '0') }}
          </div>
          <span class="label" aria-hidden="true">{{ u.label }}</span>
        </div>
      </div>

      <div class="progress">
        <div class="progress-head">
          <span>{{ status.kind === 'working' ? t('countdown.workweekProgress') : t('countdown.offProgress') }}</span>
          <span class="tabular">{{ t('countdown.done', { p: progress.toFixed(1) }) }}</span>
        </div>
        <div
          class="bar"
          role="progressbar"
          aria-valuemin="0"
          aria-valuemax="100"
          :aria-valuenow="Math.round(progress)"
          :aria-label="status.kind === 'working' ? t('countdown.workweekProgress') : t('countdown.offProgress')"
        >
          <div class="fill" :style="{ width: `${progress}%` }" />
        </div>
      </div>

      <button v-if="status.kind === 'off'" class="btn btn-primary celebrate" type="button" @click="emit('celebrate')">
        <AppIcon name="sparkles" /> {{ t('countdown.celebrate') }}
      </button>
    </template>

    <WeekStrip class="strip" :today="status.today" :rules="rules" />
  </section>
</template>

<style scoped>
.hero {
  overflow: hidden;
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.glow {
  position: absolute;
  inset: -40% -10% auto auto;
  width: 60%;
  aspect-ratio: 1;
  background: radial-gradient(circle, color-mix(in srgb, var(--accent) 35%, transparent), transparent 65%);
  pointer-events: none;
  z-index: -1;
}

.off .glow {
  background: radial-gradient(circle, color-mix(in srgb, var(--success) 35%, transparent), transparent 65%);
}

.top {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
}

.eyebrow {
  margin: 0 0 4px;
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--accent);
}

.off .eyebrow {
  color: var(--success);
}

.headline {
  margin: 0;
  font-size: clamp(1.6rem, 4vw, 2.4rem);
  font-weight: 750;
  letter-spacing: -0.025em;
  line-height: 1.15;
}

.sub {
  margin: 6px 0 0;
}

.stretch {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
}

.chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border-radius: 999px;
  font-size: 0.82rem;
  font-weight: 600;
  background: var(--surface-strong);
  border: 1px solid var(--border);
}

.chip .icon {
  width: 14px;
  height: 14px;
}

.chip.accent {
  color: var(--accent);
  border-color: color-mix(in srgb, var(--accent) 45%, transparent);
}

.chip.holiday {
  color: var(--holiday);
  border-color: color-mix(in srgb, var(--holiday) 45%, transparent);
}

.digits {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: clamp(8px, 2vw, 18px);
}

.unit {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: clamp(12px, 2.5vw, 22px) 6px;
  border-radius: 18px;
  background: var(--surface-strong);
  border: 1px solid var(--border);
}

.value {
  font-size: clamp(2.4rem, 9vw, 5.2rem);
  font-weight: 800;
  line-height: 1;
  letter-spacing: -0.04em;
  color: var(--text);
}

.label {
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  color: var(--text-muted);
}

.progress-head {
  display: flex;
  justify-content: space-between;
  margin-bottom: 8px;
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--text-muted);
}

.bar {
  height: 10px;
  border-radius: 999px;
  background: var(--surface-strong);
  overflow: hidden;
}

.fill {
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(90deg, var(--accent), var(--accent-2), var(--accent));
  background-size: 200% 100%;
  animation: flow 6s linear infinite;
  transition: width 1s linear;
}

.off .fill {
  background: linear-gradient(90deg, var(--success), var(--info), var(--success));
  background-size: 200% 100%;
}

@keyframes flow {
  to {
    background-position: -200% 0;
  }
}

.celebrate {
  align-self: flex-start;
}

.strip {
  margin-top: 4px;
}

@media (max-width: 560px) {
  .stretch {
    justify-content: flex-start;
  }
  .label {
    font-size: 0.62rem;
    letter-spacing: 0.06em;
  }
}
</style>
