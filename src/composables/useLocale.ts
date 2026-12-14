import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { DEFAULT_LOCALE, localeFromPath, localizedPath } from '@/i18n/locale-path'
import type { SupportedLocale } from '@/i18n/types'

/**
 * The URL is the only source of truth for the locale (D3): no
 * `navigator.language`, no `localStorage`, no redirect. `set`/`toggle` navigate
 * to the other language's URL; they never flip state on their own.
 *
 * Derived from the router's current route — not `window.location` — so it is
 * also correct during prerender, where `window.location` is the build server's.
 */
export function useLocale() {
  const route = useRoute()
  const router = useRouter()

  const locale = computed<SupportedLocale>(() => localeFromPath(route.path))

  function set(next: SupportedLocale) {
    const target = localizedPath(route.path, next)
    if (target === route.path) return
    // `force` because vue-router treats alias locations as the same route
    // location (matched record + params) and would otherwise report a
    // duplicated navigation instead of switching the URL prefix.
    void router.push({ path: target, hash: route.hash, query: route.query, force: true })
  }

  function toggle() {
    set(locale.value === DEFAULT_LOCALE ? 'es' : DEFAULT_LOCALE)
  }

  return { locale, set, toggle }
}
