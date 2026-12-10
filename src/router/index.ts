import type { RouterOptions } from 'vite-ssg'
import { routes } from './routes'
import { isBrowser } from '@/composables/isBrowser'

export const routerOptions: RouterOptions = {
  routes,
  scrollBehavior(to, _from, savedPosition) {
    if (!isBrowser) return { top: 0 }
    if (savedPosition) return savedPosition
    if (to.hash) {
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      // Land the target below the sticky header: --header-h is 4rem on phones and
      // 5rem from `sm`, so measure it instead of hardcoding one breakpoint's value.
      const offset = document.querySelector('header')?.getBoundingClientRect().height || 64
      return { el: to.hash, top: offset, behavior: reduce ? 'auto' : 'smooth' }
    }
    return { top: 0 }
  },
}
