import type { RouteRecordRaw } from 'vue-router'
import { localizedPath } from '@/i18n/locale-path'
import HomeView from '@/views/HomeView.vue'

export const routes: RouteRecordRaw[] = [
  { path: '/', name: 'home', component: HomeView, meta: { deck: true }, alias: '/es' },
  {
    path: '/skills',
    name: 'skills',
    component: () => import('@/views/SkillsView.vue'),
    meta: { deck: false },
    alias: localizedPath('/skills', 'es'),
  },
  {
    path: '/projects',
    name: 'projects',
    component: () => import('@/views/ProjectsView.vue'),
    meta: { deck: false },
    alias: localizedPath('/projects', 'es'),
  },
  {
    path: '/projects/:slug',
    name: 'project',
    component: () => import('@/views/ProjectDetailView.vue'),
    meta: { deck: false },
    alias: localizedPath('/projects/:slug', 'es'),
  },
  {
    path: '/experience',
    name: 'experience',
    component: () => import('@/views/ExperienceView.vue'),
    meta: { deck: false },
    alias: localizedPath('/experience', 'es'),
  },
  {
    path: '/contact',
    name: 'contact',
    component: () => import('@/views/ContactView.vue'),
    meta: { deck: false },
    alias: localizedPath('/contact', 'es'),
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: () => import('@/views/NotFoundView.vue'),
    // no alias for the catch-all so /es junk falls through to English 404
  },
]
