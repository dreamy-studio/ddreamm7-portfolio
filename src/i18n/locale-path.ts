import type { SupportedLocale } from './types'
import { SUPPORTED_LOCALES } from './types'

export const DEFAULT_LOCALE = 'en' as const
export const LOCALES = SUPPORTED_LOCALES

export function isLocale(value: unknown): value is SupportedLocale {
  return typeof value === 'string' && (LOCALES as readonly string[]).includes(value)
}

/** `/es/skills` -> `es`; anything unprefixed is the default locale. */
export function localeFromPath(path: string): SupportedLocale {
  const first = path.split('/')[1]
  return first === 'es' ? 'es' : DEFAULT_LOCALE
}

/** `/es/skills` -> `/skills`; the default locale is left as-is. */
export function stripLocale(path: string): string {
  return path === '/es' ? '/' : path.startsWith('/es/') ? path.slice(3) : path
}

export function localizedPath(path: string, locale: SupportedLocale): string {
  const bare = stripLocale(path)
  if (locale === DEFAULT_LOCALE) return bare
  return bare === '/' ? '/es' : `/es${bare}`
}
