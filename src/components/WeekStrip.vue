<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from '@/i18n'
import { formatDay } from '@/lib/format'
import { addDays, weekdayOf, type DateKey } from '@/lib/time'
import { offReason, type OffDayRules } from '@/lib/weekend'

const props = defineProps<{ today: DateKey; rules: OffDayRules }>()
const { t, locale, lang } = useI18n()

/** The calendar week containing today: Monday-first in English, Sunday-first in Japanese. */
const days = computed(() => {
  const firstDay = lang.value === 'ja' ? 0 : 1
  const start = addDays(props.today, -((weekdayOf(props.today) - firstDay + 7) % 7))
  return Array.from({ length: 7 }, (_, i) => {
    const key = addDays(start, i)
    const reason = offReason(key, props.rules)
    const holiday = reason?.kind === 'holiday' ? reason.holiday : null
    return {
      key,
      weekday: formatDay(key, locale.value, { weekday: 'short' }),
      day: String(Number(key.slice(8, 10))),
      isToday: key === props.today,
      isPast: key < props.today,
      off: reason !== null,
      holiday,
      holidayName: holiday ? (lang.value === 'en' ? holiday.name : holiday.localName) : null,
    }
  })
})
</script>

<template>
  <ol class="week" :aria-label="t('week.title')">
    <li
      v-for="d in days"
      :key="d.key"
      :class="{ today: d.isToday, past: d.isPast, off: d.off, holiday: d.holiday }"
      :title="d.holidayName ?? undefined"
      :aria-current="d.isToday ? 'date' : undefined"
    >
      <span class="wd">{{ d.weekday }}</span>
      <span class="num tabular">{{ d.day }}</span>
      <span class="tag">
        <template v-if="d.holiday">{{ t('week.holiday') }}</template>
        <template v-else-if="d.off">{{ t('week.off') }}</template>
        <template v-else-if="d.isToday">{{ t('week.today') }}</template>
        <template v-else>&nbsp;</template>
      </span>
    </li>
  </ol>
</template>

<style scoped>
.week {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}

li {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  padding: 10px 4px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border);
  background: var(--surface);
  transition: transform 0.2s var(--ease);
}

li:hover {
  transform: translateY(-2px);
}

.wd {
  font-size: 0.72rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--text-muted);
}

.num {
  font-size: 1.25rem;
  font-weight: 700;
}

.tag {
  font-size: 0.65rem;
  font-weight: 600;
  color: var(--text-faint);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
}

.past {
  opacity: 0.5;
}

.off {
  background: color-mix(in srgb, var(--success) 16%, transparent);
  border-color: color-mix(in srgb, var(--success) 40%, transparent);
}

.off .tag {
  color: var(--success);
}

.holiday {
  background: color-mix(in srgb, var(--holiday) 16%, transparent);
  border-color: color-mix(in srgb, var(--holiday) 45%, transparent);
}

.holiday .tag {
  color: var(--holiday);
}

.today {
  border-color: var(--accent);
  box-shadow: 0 0 0 1px var(--accent), 0 8px 24px -10px var(--accent);
  opacity: 1;
}

.today .tag {
  color: var(--accent);
}

@media (max-width: 480px) {
  .week {
    gap: 4px;
  }
  li {
    padding: 8px 2px;
  }
  .num {
    font-size: 1.05rem;
  }
}
</style>
