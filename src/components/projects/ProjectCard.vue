<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import type { Project } from '@/types'

const props = defineProps<{ project: Project }>()

const { t } = useI18n()

const linkClass =
  'flex-1 border border-ctp-surface1 bg-ctp-surface0/60 text-ctp-subtext1 hover:border-accent hover:text-accent inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors'
</script>

<template>
  <article
    data-testid="project-card"
    class="border-ctp-surface1 bg-ctp-mantle/40 hover:border-accent flex flex-col overflow-hidden rounded-2xl border transition-colors"
  >
    <div class="bg-ctp-crust relative aspect-video w-full overflow-hidden">
      <img
        v-if="props.project.cover"
        :src="props.project.cover"
        :alt="t(`projects.items.${props.project.slug}.title`)"
        class="h-full w-full object-cover"
        loading="lazy"
        decoding="async"
      >
      <div
        v-else
        class="text-ctp-overlay1 flex h-full w-full items-center justify-center text-sm"
      >
        {{ t(`projects.items.${props.project.slug}.title`) }}
      </div>
    </div>

    <div class="flex flex-1 flex-col gap-2 p-4 sm:p-6">
      <h3 class="text-lg font-semibold">
        <RouterLink
          :to="{ name: 'project', params: { slug: props.project.slug } }"
          class="text-ctp-text hover:text-accent transition-colors"
        >
          {{ t(`projects.items.${props.project.slug}.title`) }}
        </RouterLink>
      </h3>

      <p class="text-ctp-subtext1 line-clamp-2 text-sm">
        {{ t(`projects.items.${props.project.slug}.description`) }}
      </p>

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
  </article>
</template>
