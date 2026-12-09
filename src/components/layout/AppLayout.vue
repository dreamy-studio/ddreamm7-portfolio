<script setup lang="ts">
import { nextTick, useTemplateRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import AppHeader from '@/components/layout/AppHeader.vue'
import AppFooter from '@/components/layout/AppFooter.vue'
import { useScrollProgress } from '@/composables/useScrollProgress'
import { useScrollReveal } from '@/composables/useScrollReveal'
import { provideNavigation } from '@/composables/useNavigation'

const { locale } = useI18n()
const route = useRoute()
const router = useRouter()
const progress = useScrollProgress()
const layout = useTemplateRef<HTMLElement>('layout')
const mainEl = useTemplateRef<HTMLElement>('main')

useScrollReveal(layout, { selector: 'header, footer' })

provideNavigation({
  jumpById: (id: string) => {
    if (route.name === 'home') {
      document.getElementById(id)?.scrollIntoView({ block: 'start' })
      return
    }
    void router.push({ name: 'home', hash: `#${id}` })
  },
})

watch(
  () => locale.value,
  () => {
    void nextTick(() => {
      ScrollTrigger.refresh()
    })
  },
)

watch(
  () => route.fullPath,
  () => {
    void nextTick(() => mainEl.value?.focus())
  },
  { flush: 'post' },
)
</script>

<template>
  <div
    ref="layout"
    class="flex min-h-dvh flex-col"
  >
    <AppHeader />
    <main
      id="main"
      ref="main"
      tabindex="-1"
      class="flex-1"
    >
      <RouterView />
    </main>
    <AppFooter :progress="progress" />
  </div>
</template>
