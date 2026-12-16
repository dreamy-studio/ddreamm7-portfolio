<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import type { Project } from '@/types'
import ProjectArt from '@/components/projects/ProjectArt.vue'
import AppCard from '@/components/ui/AppCard.vue'

const props = defineProps<{ project: Project; featured?: boolean }>()

const { t } = useI18n()

const linkClass =
  'state-layer flex-1 border border-outline bg-surface text-on-surface inline-flex items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-label-large font-medium transition-colors'
</script>

<template>
  <AppCard
    as="article"
    data-testid="project-card"
    variant="elevated"
    :interactive="true"
    class="!p-0 flex flex-col overflow-hidden"
    :class="props.featured ? 'sm:col-span-2' : ''"
  >
    <ProjectArt
      class="block"
      :title="t(`projects.items.${props.project.slug}.title`)"
      :src="props.project.cover"
    />

    <div class="flex flex-1 flex-col gap-2 p-4 sm:p-6">
      <h3 class="text-title-large font-semibold">
        <RouterLink
          :to="{ name: 'project', params: { slug: props.project.slug } }"
          class="text-on-surface transition-colors"
        >
          {{ t(`projects.items.${props.project.slug}.title`) }}
        </RouterLink>
      </h3>

      <p class="text-on-surface-variant line-clamp-2 text-body-medium">
        {{ t(`projects.items.${props.project.slug}.description`) }}
      </p>

      <span
        v-if="props.project.status !== 'shipped'"
        class="border-outline text-on-surface-variant w-fit rounded-full border px-2 py-0.5 text-label-small font-medium tracking-wide uppercase"
        data-testid="project-status"
        :data-status="props.project.status"
      >{{ t(`projects.status.${props.project.status}`) }}</span>

      <div
        v-if="props.project.links?.source || props.project.links?.download"
        class="mt-auto flex flex-wrap items-stretch gap-2 pt-2"
      >
        <a
          v-if="props.project.links?.source"
          :href="props.project.links.source"
          target="_blank"
          rel="noopener noreferrer"
          :class="linkClass"
        >
          {{ t('projects.source') }}
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.5"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M7 17 17 7M7 7h10v10" />
          </svg>
        </a>

        <a
          v-if="props.project.links?.download"
          :href="props.project.links.download"
          target="_blank"
          rel="noopener noreferrer"
          :class="linkClass"
        >
          {{ t('projects.download') }}
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.5"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3" />
          </svg>
        </a>
      </div>
    </div>
  </AppCard>
</template>
