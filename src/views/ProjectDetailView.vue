<script setup lang="ts">
import { computed, useTemplateRef } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { getProject } from '@/data/projects'
import TagChip from '@/components/ui/TagChip.vue'
import NotFoundView from '@/views/NotFoundView.vue'
import ProjectArt from '@/components/projects/ProjectArt.vue'
import { useScrollReveal } from '@/composables/useScrollReveal'

const route = useRoute()
const { t, tm } = useI18n()
const root = useTemplateRef<HTMLElement>('root')

useScrollReveal(root)

const project = computed(() => {
  const slug = route.params.slug
  return typeof slug === 'string' ? getProject(slug) : undefined
})

const title = computed(() => (project.value ? t(`projects.items.${project.value.slug}.title`) : ''))

const overview = computed(() => {
  const slug = project.value?.slug
  return slug ? (tm(`projects.items.${slug}.overview`) as string[]) : []
})

const highlights = computed(() => {
  const slug = project.value?.slug
  return slug ? (tm(`projects.items.${slug}.highlights`) as string[]) : []
})

const screenshots = computed(() => {
  const slug = project.value?.slug
  if (!slug) return []
  const caption = (tm(`projects.items.${slug}.shots`) as string[]) ?? []
  const src = project.value?.screenshots ?? []
  const count = Math.max(caption.length, src.length, 2) // D6: never an empty section
  return Array.from({ length: count }, (_, i) => ({
    caption: caption[i] ?? title.value,
    src: src[i],
  }))
})

const linkClass =
  'border-ctp-surface1 bg-ctp-surface0/60 text-ctp-subtext1 hover:border-accent hover:text-accent inline-flex items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-sm font-medium transition-colors'

const metaLabelClass = 'text-ctp-overlay1 text-xs font-medium tracking-wide uppercase'
</script>

<template>
  <div ref="root">
    <NotFoundView v-if="!project" />

    <section
      v-else
      class="w-full py-16 sm:py-24"
    >
      <div class="flex flex-col gap-6 section-container sm:gap-8">
        <RouterLink
          :to="{ name: 'projects' }"
          class="text-ctp-subtext1 hover:text-accent inline-flex w-fit items-center gap-1.5 text-sm font-medium transition-colors"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.5"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M19 12H5M12 19l-7-7 7-7" />
          </svg>
          {{ t('projects.back') }}
        </RouterLink>

        <div class="flex flex-col gap-2">
          <h1
            data-reveal
            class="text-ctp-text text-3xl font-bold sm:text-4xl"
          >
            {{ title }}
          </h1>
          <div
            data-reveal
            class="flex flex-wrap items-center gap-3"
          >
            <p class="text-accent-soft text-sm font-medium sm:text-base">
              {{ t(`projects.items.${project.slug}.role`) }}
            </p>
            <span
              v-if="project.status !== 'shipped'"
              class="border-ctp-surface2 text-ctp-overlay1 w-fit rounded-full border px-2 py-0.5 text-[11px] font-medium tracking-wide uppercase"
              data-testid="project-status"
              :data-status="project.status"
            >{{ t(`projects.status.${project.status}`) }}</span>
          </div>
        </div>

        <div
          data-reveal
          class="flex flex-wrap items-center gap-x-8 gap-y-4"
        >
          <div class="flex flex-col gap-1">
            <span :class="metaLabelClass">{{ t('projects.detail.year') }}</span>
            <span class="text-ctp-text text-sm font-medium">{{ project.year }}</span>
          </div>

          <div
            v-if="project.stack.length > 0"
            class="flex flex-col gap-1.5"
          >
            <span :class="metaLabelClass">{{ t('projects.detail.stack') }}</span>
            <div class="flex flex-wrap gap-2">
              <TagChip
                v-for="tech in project.stack"
                :key="tech"
                :label="tech"
              />
            </div>
          </div>
        </div>

        <div
          data-reveal
          class="bg-ctp-crust overflow-hidden rounded-2xl"
        >
          <ProjectArt
            :title="title"
            :src="project.cover"
          />
        </div>

        <div class="flex max-w-3xl flex-col gap-4">
          <p
            v-for="(paragraph, i) in overview"
            :key="i"
            data-reveal
            class="text-ctp-subtext1 leading-relaxed"
          >
            {{ paragraph }}
          </p>
        </div>

        <div class="flex max-w-3xl flex-col gap-3">
          <h2
            data-reveal
            class="text-ctp-text text-xl font-semibold sm:text-2xl"
          >
            {{ t(project.status === 'wip' ? 'projects.detail.nextSteps' : 'projects.detail.highlights') }}
          </h2>

          <ul class="flex flex-col gap-2">
            <li
              v-for="(highlight, i) in highlights"
              :key="i"
              data-reveal
              class="text-ctp-subtext1 flex items-start gap-2.5 leading-relaxed"
            >
              <span class="bg-accent mt-2 block h-1.5 w-1.5 shrink-0 rounded-full" />
              {{ highlight }}
            </li>
          </ul>
        </div>

        <div class="flex max-w-5xl flex-col gap-4">
          <h2
            data-reveal
            class="text-ctp-text text-xl font-semibold sm:text-2xl"
          >
            {{ t('projects.detail.screenshots') }}
          </h2>
          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <figure
              v-for="(shot, i) in screenshots"
              :key="i"
              data-reveal
              class="flex flex-col gap-2"
            >
              <ProjectArt
                class="rounded-xl"
                :title="title"
                :caption="shot.caption"
                :src="shot.src"
              />
              <figcaption class="text-ctp-overlay1 text-xs">
                {{ shot.caption }}
              </figcaption>
            </figure>
          </div>
        </div>

        <div
          v-if="project.links?.source || project.links?.download"
          data-reveal
          class="flex flex-wrap items-stretch gap-3"
        >
          <a
            v-if="project.links?.source"
            :href="project.links.source"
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
            v-if="project.links?.download"
            :href="project.links.download"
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
    </section>
  </div>
</template>
