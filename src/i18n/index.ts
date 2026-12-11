import { computed } from 'vue'
import { en } from './en'
import { ja } from './ja'
import { settings } from '@/composables/useSettings'

type Widen<T> = T extends string ? string : { [K in keyof T]: Widen<T[K]> }
export type Messages = Widen<typeof en>

export const LANGUAGES = [
  { code: 'en', label: 'English', locale: 'en-GB' },
  { code: 'ja', label: '日本語', locale: 'ja-JP' },
] as const

export type Language = (typeof LANGUAGES)[number]['code']

const catalogs: Record<Language, Messages> = { en, ja }

export function isLanguage(code: string): code is Language {
  return LANGUAGES.some((l) => l.code === code)
}

/** Dot-path keys of the message tree, e.g. "countdown.daysToGo". */
type Paths<T, P extends string = ''> = {
  [K in keyof T & string]: T[K] extends string ? `${P}${K}` : Paths<T[K], `${P}${K}.`>
}[keyof T & string]
export type MessageKey = Paths<Messages>

function lookup(tree: Messages, key: string): string {
  let node: unknown = tree
  for (const part of key.split('.')) node = (node as Record<string, unknown> | undefined)?.[part]
  return typeof node === 'string' ? node : key
}

export function translate(lang: Language, key: MessageKey, params?: Record<string, string | number>): string {
  const text = lookup(catalogs[lang], key)
  return params ? text.replace(/\{(\w+)\}/g, (m, name: string) => (name in params ? String(params[name]) : m)) : text
}

export function useI18n() {
  const lang = computed(() => settings.language)
  const locale = computed(() => LANGUAGES.find((l) => l.code === lang.value)!.locale)
  const t = (key: MessageKey, params?: Record<string, string | number>) => translate(lang.value, key, params)
  return { t, lang, locale }
}
