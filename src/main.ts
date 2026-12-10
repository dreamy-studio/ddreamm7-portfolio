import { ViteSSG } from 'vite-ssg'
import type { RouteRecordRaw } from 'vue-router'
import App from './App.vue'
import { i18n } from './i18n'
import { routerOptions } from './router'
import { projects } from './data/projects'
import { useTheme } from './composables/useTheme'
import { useAccent } from './composables/useAccent'
import { useLocale } from './composables/useLocale'
import { vHoverGsap } from './directives/vHoverGsap'
import '@fontsource-variable/inter'
import '@fontsource-variable/jetbrains-mono'
import './style.css'

const STATIC_PATHS = ['/', '/skills', '/projects', '/experience', '/contact', '/404']

export const createApp = ViteSSG(App, routerOptions, ({ app }) => {
  app.use(i18n)
  app.directive('hover-gsap', vHoverGsap)

  // Initialize global state BEFORE mount to avoid FOUC and ensure the first
  // paint already shows the correct theme/accent/locale.
  useTheme()
  useAccent()
  useLocale()
})

/** Explicit, because in-app links resolve by route *name* and therefore always
 *  produce the unprefixed path — crawling them would never find `/es/…`. */
export function includedRoutes(_paths: string[], _routes: RouteRecordRaw[]): string[] {
  const base = [...STATIC_PATHS, ...projects.map((p) => `/projects/${p.slug}`)]
  return base
}
