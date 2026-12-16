<script setup lang="ts">
import { nextTick, onBeforeUnmount, useTemplateRef, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import AppHeader from '@/components/layout/AppHeader.vue'
import AppFooter from '@/components/layout/AppFooter.vue'
import { useScrollProgress } from '@/composables/useScrollProgress'
import { useScrollReveal } from '@/composables/useScrollReveal'
import { useActiveSection } from '@/composables/useActiveSection'
import { usePageSeo } from '@/seo/usePageSeo'

const { locale } = useI18n()
const router = useRouter()
const progress = useScrollProgress()
const layout = useTemplateRef<HTMLElement>('layout')
const mainEl = useTemplateRef<HTMLElement>('main')
const activeSection = useActiveSection(['hero', 'about', 'skills', 'projects', 'experience', 'contact'])

usePageSeo()
useScrollReveal(layout, { selector: 'header, footer' })

watch(
  () => locale.value,
  () => {
    void nextTick(() => {
      ScrollTrigger.refresh()
    })
  },
)

// Move focus to the new page on client-side navigation only. The router's
// first navigation starts from START_LOCATION (an empty `matched`), and it
// resolves after this component mounts, so a bare `route.fullPath` watcher
// would also steal focus on a hard refresh. A same-page hash change belongs to
// the skip link and in-page anchors, which set their own focus starting point.
const stopAfterEach = router.afterEach((to, from) => {
  if (from.matched.length === 0 || to.path === from.path) return
  void nextTick(() => mainEl.value?.focus({ preventScroll: true }))
})

onBeforeUnmount(stopAfterEach)
</script>

<template>
  <div
    ref="layout"
    class="flex min-h-dvh flex-col"
  >
    <AppHeader :active-section="activeSection" />
    <main
      id="main"
      ref="main"
      tabindex="-1"
      class="flex-1 outline-none"
    >
      <RouterView />
    </main>
    <AppFooter :progress="progress" />
  </div>
</template>
