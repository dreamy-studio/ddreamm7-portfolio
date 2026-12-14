import { createI18n } from 'vue-i18n'
import type { MessageSchema, SupportedLocale } from './types'
import en from './locales/en.json'
import es from './locales/es.json'

export function createI18nInstance(locale: SupportedLocale) {
  return createI18n<[MessageSchema], SupportedLocale>({
    legacy: false,
    globalInjection: true,
    locale,
    fallbackLocale: 'en',
    messages: { en, es },
  })
}

export type { SupportedLocale }
