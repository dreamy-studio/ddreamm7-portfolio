<script setup lang="ts">
import { computed, useTemplateRef } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import HeroSection from '@/components/sections/HeroSection.vue'
import AboutSection from '@/components/sections/AboutSection.vue'
import { useScrollReveal } from '@/composables/useScrollReveal'
import { useDeckSnap } from '@/composables/useDeckSnap'

const { t } = useI18n()
const route = useRoute()
const deck = useTemplateRef<HTMLElement>('deck')

useDeckSnap(computed(() => route.meta.deck === true))
useScrollReveal(deck)
</script>

<template>
  <div
    ref="deck"
    class="w-full"
  >
    <a
      href="#about"
      class="focus:bg-surface-container-high focus:text-on-surface sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:px-3 focus:py-2 focus:text-label-large"
    >
      {{ t('nav.skipToContent') }}
    </a>
    <HeroSection />
    <AboutSection />
  </div>
</template>
