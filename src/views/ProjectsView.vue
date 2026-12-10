<script setup lang="ts">
import { useTemplateRef } from 'vue'
import { useI18n } from 'vue-i18n'
import SectionHeading from '@/components/ui/SectionHeading.vue'
import ProjectGrid from '@/components/projects/ProjectGrid.vue'
import { useScrollReveal } from '@/composables/useScrollReveal'

const { t } = useI18n()
const root = useTemplateRef<HTMLElement>('root')
useScrollReveal(root)
</script>

<template>
  <div ref="root">
    <section
      id="projects"
      class="w-full py-16 sm:py-24"
      aria-label="Projects"
    >
      <div class="flex flex-col gap-6 section-container sm:gap-10">
        <SectionHeading
          :level="1"
          shimmer
        >
          {{ t('projects.heading') }}
        </SectionHeading>

        <ProjectGrid />
      </div>
    </section>
  </div>
</template>
