import { ViteSSG } from 'vite-ssg'
import { START_LOCATION, type RouteRecordRaw } from 'vue-router'
import type { WritableComputedRef } from 'vue'
import App from './App.vue'
import { createI18nInstance } from './i18n'
import { DEFAULT_LOCALE, localeFromPath, localizedPath } from './i18n/locale-path'
import type { SupportedLocale } from './i18n/types'
import { routerOptions } from './router'
import { useTheme } from './composables/useTheme'
import { useAccent } from './composables/useAccent'
import { vHoverGsap } from './directives/vHoverGsap'
import { projects } from './data/projects'
import '@fontsource-variable/inter'
import '@fontsource-variable/jetbrains-mono'
import './style.css'

const STATIC_PATHS = ['/', '/skills', '/projects', '/experience', '/contact', '/404']

export const createApp = ViteSSG(
  App,
  routerOptions,
  ({ app, router }) => {
    const i18n = createI18nInstance(localeFromPath(router.currentRoute.value.path))
    app.use(i18n)
    app.directive('hover-gsap', vHoverGsap)

    // vue-i18n v11 narrows `locale` to the literal type passed to createI18n;
    // widen it back to the SupportedLocale union so it can be assigned per route.
    const globalLocale = i18n.global.locale as unknown as WritableComputedRef<SupportedLocale>

    // Links resolve by route *name*, so from `/es/projects` a click on "Skills"
    // resolves to `/skills` and would drop the language. Re-prefix it (D4).
    router.beforeEach((to, from) => {
      if (from === START_LOCATION) return true // first load: the URL wins
      if (localeFromPath(to.path) !== DEFAULT_LOCALE) return true // explicit /es target
      const current = localeFromPath(from.path)
      if (current === DEFAULT_LOCALE) return true
      const expected = localizedPath(to.path, current)
      if (expected === from.path) return false // already there in this language
      return { path: expected, hash: to.hash, query: to.query }
    })

    // One i18n instance per app (D5), so this writes to *this* render's locale
    // only. Runs during vite-ssg's prerender push too, which is what puts
    // Spanish copy into dist/es/*.html.
    router.afterEach((to) => {
      globalLocale.value = localeFromPath(to.path)
    })

    // Theme/accent are client state; the composables no-op outside the browser.
    useTheme()
    useAccent()
  },
)

/** Explicit, because in-app links resolve by route *name* and therefore always
 *  produce the unprefixed path — crawling them would never find `/es/…`. */
export function includedRoutes(_paths: string[], _routes: RouteRecordRaw[]): string[] {
  const base = [...STATIC_PATHS, ...projects.map((p) => `/projects/${p.slug}`)]
  return [...base, ...base.map((p) => localizedPath(p, 'es'))]
}
