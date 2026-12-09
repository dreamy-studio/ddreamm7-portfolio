import { createRouter, createWebHistory } from 'vue-router'
import { routes } from './routes'

export const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
  scrollBehavior(to, _from, savedPosition) {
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
})
