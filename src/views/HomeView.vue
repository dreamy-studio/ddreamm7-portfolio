<script setup lang="ts">
import { computed, useTemplateRef } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import HeroSection from '@/components/sections/HeroSection.vue'
import AboutSection from '@/components/sections/AboutSection.vue'
import SkillsSection from '@/components/sections/SkillsSection.vue'
import ProjectsSection from '@/components/sections/ProjectsSection.vue'
import ExperienceSection from '@/components/sections/ExperienceSection.vue'
import ContactSection from '@/components/sections/ContactSection.vue'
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
    <SkillsSection :level="2" />
    <ProjectsSection
      :limit="3"
      :level="2"
    />
    <ExperienceSection :level="2" />
    <ContactSection :level="2" />
  </div>
</template>
