<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from './AppIcon.vue'
import { settings } from '@/composables/useSettings'
import { useI18n } from '@/i18n'
import { formatClock, formatLongDate, zoneLabel } from '@/lib/format'

const props = defineProps<{ now: number; online: boolean }>()
const emit = defineEmits<{ settings: []; theme: [] }>()
const { t, locale } = useI18n()

const clock = computed(() => formatClock(props.now, settings.timeZone, locale.value, settings.hour12))
const date = computed(() => formatLongDate(props.now, settings.timeZone, locale.value))
const zone = computed(() => zoneLabel(props.now, settings.timeZone, locale.value))
const themeIcon = computed(() => (settings.theme === 'auto' ? 'auto' : settings.theme === 'light' ? 'sun' : 'moon'))
</script>

<template>
  <header class="header">
    <a class="brand" href="./" aria-label="YasumiDoko">
      <img src="@/assets/logo.png" alt="" width="40" height="40" />
      <span>
        <strong>YasumiDoko</strong>
        <small lang="ja">休みどこ？</small>
      </span>
    </a>

    <div class="clock" aria-live="off">
      <time class="tabular" :datetime="new Date(now).toISOString()">{{ clock }}</time>
      <span class="muted">{{ date }} · {{ zone }}</span>
    </div>

    <div class="actions">
      <span v-if="!online" class="offline" :title="t('app.offline')">
        <AppIcon name="offline" /><span class="visually-hidden">{{ t('app.offline') }}</span>
      </span>
      <button
        class="btn icon-btn"
        type="button"
        :title="`${t('app.toggleTheme')} (T)`"
        :aria-label="`${t('app.toggleTheme')}: ${t(`settings.themes.${settings.theme}`)}`"
        @click="emit('theme')"
      >
        <AppIcon :name="themeIcon" />
      </button>
      <button class="btn icon-btn" type="button" :title="`${t('app.openSettings')} (,)`" :aria-label="t('app.openSettings')" @click="emit('settings')">
        <AppIcon name="settings" />
      </button>
    </div>
  </header>
</template>

<style scoped>
.header {
  position: sticky;
  top: 0;
  z-index: 10;
  margin-inline: -16px;
  padding-inline: 16px;
  background: color-mix(in srgb, var(--bg) 70%, transparent);
  backdrop-filter: blur(16px) saturate(140%);
  -webkit-backdrop-filter: blur(16px) saturate(140%);
  border-bottom: 1px solid var(--border);
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: 16px;
  padding-block: 18px 14px;
}

.brand {
  display: flex;
  align-items: center;
  gap: 12px;
  text-decoration: none;
}

.brand img {
  border-radius: 12px;
  box-shadow: 0 6px 20px -6px color-mix(in srgb, var(--accent) 60%, transparent);
}

.brand span {
  display: flex;
  flex-direction: column;
  line-height: 1.15;
}

.brand strong {
  font-size: 1.15rem;
  letter-spacing: -0.01em;
}

.brand small {
  font-size: 0.75rem;
  color: var(--text-muted);
}

.clock {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}

.clock time {
  font-size: 1.4rem;
  font-weight: 650;
  letter-spacing: -0.01em;
}

.clock span {
  font-size: 0.8rem;
}

.actions {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 8px;
}

.offline {
  display: inline-flex;
  color: var(--danger);
}

@media (max-width: 720px) {
  .header {
    grid-template-columns: 1fr auto;
  }
  .header {
    padding-block: 12px 10px;
  }
  .clock {
    grid-row: 2;
    grid-column: 1 / -1;
    flex-direction: row;
    justify-content: center;
    align-items: baseline;
    gap: 10px;
  }
  .clock time {
    font-size: 1.1rem;
  }
}
</style>
