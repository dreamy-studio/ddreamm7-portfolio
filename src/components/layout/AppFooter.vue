<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { NAV_SECTIONS, isNavItemCurrent } from '@/router/nav'
import { useRoute } from 'vue-router'

const props = defineProps<{ activeSection?: string }>()

const { t } = useI18n()
const route = useRoute()
const year = new Date().getFullYear()
</script>

<template>
  <footer class="border-outline-variant bg-surface text-on-surface-variant border-t py-8">
    <div class="section-container flex flex-col items-center gap-4 px-4 sm:flex-row sm:justify-between sm:px-6 md:px-8 lg:px-12">
      <p class="text-body-small">
        © {{ year }} David Garcia · {{ t('footer.madeWith') }}
      </p>
      <nav
        class="flex flex-wrap justify-center gap-x-4 gap-y-2"
        :aria-label="t('nav.items.hero')"
      >
        <RouterLink
          v-for="s in NAV_SECTIONS"
          :key="s.key"
          :to="s.to"
          :aria-current="isNavItemCurrent(route, s.key, props.activeSection) ? 'page' : undefined"
          class="state-layer hover:text-on-surface rounded-full px-2 py-1 text-label-large transition-colors"
          :class="isNavItemCurrent(route, s.key, props.activeSection) ? 'text-on-surface' : 'text-on-surface-variant'"
        >
          {{ t(`nav.items.${s.key}`) }}
        </RouterLink>
      </nav>
    </div>
  </footer>
</template>
