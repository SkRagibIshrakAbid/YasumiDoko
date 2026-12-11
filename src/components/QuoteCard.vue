<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import AppIcon from './AppIcon.vue'
import { EMOJIS, QUOTES } from '@/data/quotes'
import { useI18n } from '@/i18n'
import { weekdayOf, type DateKey } from '@/lib/time'

const props = defineProps<{ today: DateKey }>()
const { t, lang } = useI18n()

/** Stable per day, so a reload shows the same quote; "another one" steps through the rest. */
function seed(key: DateKey) {
  return [...key].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7)
}

const offset = ref(0)
const emojiOffset = ref(0)
watch(() => props.today, () => (offset.value = emojiOffset.value = 0))

const quotes = computed(() => QUOTES[lang.value][weekdayOf(props.today)] ?? [])
const quote = computed(() => quotes.value[(seed(props.today) + offset.value) % quotes.value.length] ?? '')
const emoji = computed(() => EMOJIS[(seed(props.today) + emojiOffset.value * 7) % EMOJIS.length])

const copied = ref(false)
const canShare = typeof navigator !== 'undefined' && 'share' in navigator

function next() {
  offset.value++
  emojiOffset.value++
}

async function copy() {
  try {
    await navigator.clipboard.writeText(`${quote.value} ${emoji.value}`)
    copied.value = true
    setTimeout(() => (copied.value = false), 1600)
  } catch {
    /* clipboard blocked — nothing useful to do */
  }
}

async function share() {
  try {
    await navigator.share({ text: `${quote.value} ${emoji.value} — YasumiDoko`, url: location.href })
  } catch {
    /* user cancelled */
  }
}

defineExpose({ next })
</script>

<template>
  <section class="card quote" aria-labelledby="quote-title">
    <h2 id="quote-title" class="card-title"><AppIcon name="quote" /> {{ t('quote.title') }}</h2>
    <Transition name="fade" mode="out-in">
      <blockquote :key="quote">
        <p>{{ quote }} <span class="emoji" aria-hidden="true">{{ emoji }}</span></p>
      </blockquote>
    </Transition>
    <div class="row">
      <button class="btn" type="button" :title="`${t('quote.another')} (Q)`" @click="next">
        <AppIcon name="refresh" /> {{ t('quote.another') }}
      </button>
      <button class="btn icon-btn" type="button" :aria-label="copied ? t('quote.copied') : t('quote.copy')" :title="t('quote.copy')" @click="copy">
        <AppIcon :name="copied ? 'check' : 'copy'" />
      </button>
      <button v-if="canShare" class="btn icon-btn" type="button" :aria-label="t('quote.share')" :title="t('quote.share')" @click="share">
        <AppIcon name="share" />
      </button>
      <span class="visually-hidden" aria-live="polite">{{ copied ? t('quote.copied') : '' }}</span>
    </div>
  </section>
</template>

<style scoped>
.quote {
  display: flex;
  flex-direction: column;
}

blockquote {
  flex: 1;
  margin: 0 0 20px;
}

blockquote p {
  margin: 0;
  font-size: clamp(1.1rem, 2vw, 1.3rem);
  font-weight: 550;
  line-height: 1.5;
  letter-spacing: -0.01em;
}

.emoji {
  display: inline-block;
  animation: pop 0.5s var(--ease);
}

@keyframes pop {
  from {
    transform: scale(0.4) rotate(-20deg);
  }
}

.row {
  display: flex;
  gap: 8px;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.25s, transform 0.25s var(--ease);
}

.fade-enter-from {
  opacity: 0;
  transform: translateY(6px);
}

.fade-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}
</style>
