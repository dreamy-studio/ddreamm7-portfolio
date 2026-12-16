<script setup lang="ts">
import { computed, useTemplateRef } from 'vue'
import { useI18n } from 'vue-i18n'
import SectionHeading from '@/components/ui/SectionHeading.vue'
import ProjectGrid from '@/components/projects/ProjectGrid.vue'
import { projects } from '@/data/projects'
import { useScrollReveal } from '@/composables/useScrollReveal'

const props = withDefaults(defineProps<{ limit?: number; level?: 1 | 2 }>(), { limit: undefined, level: 2 })

const { t } = useI18n()
const root = useTemplateRef<HTMLElement>('root')
useScrollReveal(root)

const shown = computed(() => (props.limit ? projects.slice(0, props.limit) : projects))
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
          :level="props.level"
        >
          {{ t('projects.heading') }}
        </SectionHeading>

        <ProjectGrid :items="shown" />

        <RouterLink
          v-if="props.limit && props.limit < projects.length"
          :to="{ name: 'projects' }"
          data-reveal
          class="text-on-surface-variant state-layer inline-flex w-fit items-center gap-1.5 rounded-full px-2 py-1 text-label-large font-medium transition-colors"
        >
          {{ t('projects.viewAll') }}
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M5 12h14M12 5l7 7-7 7" />
          </svg>
        </RouterLink>
      </div>
    </section>
  </div>
</template>
