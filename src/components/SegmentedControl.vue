<script setup lang="ts" generic="T extends string | boolean">
import { useTemplateRef } from 'vue'
import AppIcon, { type IconName } from './AppIcon.vue'

/** A radio group styled as a pill switcher, following the WAI-ARIA radio group pattern. */
const props = defineProps<{
  options: readonly { value: T; label: string; icon?: IconName; lang?: string }[]
  labelledby: string
}>()
const model = defineModel<T>({ required: true })
const buttons = useTemplateRef<HTMLButtonElement[]>('buttons')

function onKey(e: KeyboardEvent) {
  const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0
  if (!step) return
  e.preventDefault()
  const n = props.options.length
  const i = (props.options.findIndex((o) => o.value === model.value) + step + n) % n
  model.value = props.options[i]!.value
  buttons.value?.[i]?.focus()
}
</script>

<template>
  <div class="segmented" role="radiogroup" :aria-labelledby="labelledby" @keydown="onKey">
    <button
      v-for="o in options"
      :key="String(o.value)"
      ref="buttons"
      type="button"
      role="radio"
      :aria-checked="model === o.value"
      :tabindex="model === o.value ? 0 : -1"
      :lang="o.lang"
      @click="model = o.value"
    >
      <AppIcon v-if="o.icon" :name="o.icon" /> {{ o.label }}
    </button>
  </div>
</template>

<style scoped>
.segmented {
  display: flex;
  padding: 4px;
  gap: 4px;
  border-radius: 999px;
  background: var(--surface);
  border: 1px solid var(--border);
}

button {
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

button[aria-checked='true'] {
  background: var(--surface-hover);
  color: var(--text);
  box-shadow: 0 2px 8px -2px rgba(0, 0, 0, 0.25);
}
</style>
