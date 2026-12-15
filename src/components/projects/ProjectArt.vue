<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

const props = defineProps<{ title: string; caption?: string; src?: string }>()

const { t } = useI18n()

const frameLabel = computed(() => {
  const base = props.caption ? `${props.title} — ${props.caption}` : props.title
  return `${base} — ${t('projects.placeholder')}`
})
</script>

<template>
  <div class="relative aspect-video w-full overflow-hidden">
    <img
      v-if="props.src"
      :src="props.src"
      :alt="props.caption ? `${props.title} — ${props.caption}` : props.title"
      class="h-full w-full object-cover"
      loading="lazy"
      decoding="async"
    >
    <div
      v-else
      data-testid="project-art-placeholder"
      role="img"
      :aria-label="frameLabel"
      class="bg-ctp-crust relative flex h-full w-full flex-col items-center justify-center gap-3 overflow-hidden px-6 text-center"
    >
      <div
        aria-hidden="true"
        class="pointer-events-none absolute inset-0 opacity-40"
        style="background-image: linear-gradient(to right, color-mix(in oklab, var(--accent) 18%, transparent) 1px, transparent 1px), linear-gradient(to bottom, color-mix(in oklab, var(--accent) 18%, transparent) 1px, transparent 1px); background-size: 28px 28px;"
      />
      <div
        aria-hidden="true"
        class="border-accent/20 pointer-events-none absolute inset-4 rounded-lg border"
      />
      <div
        aria-hidden="true"
        class="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,color-mix(in_oklab,var(--accent)_18%,transparent),transparent_60%)]"
      />
      <span class="border-ctp-surface2 text-ctp-overlay1 relative rounded-full border px-2 py-0.5 text-[11px] font-medium tracking-wide uppercase">
        {{ t('projects.placeholder') }}
      </span>
      <p class="text-ctp-subtext0 relative text-sm font-medium sm:text-base">
        {{ props.title }}
      </p>
      <p
        v-if="props.caption"
        class="text-ctp-overlay1 relative max-w-[28rem] text-xs sm:text-sm"
      >
        {{ props.caption }}
      </p>
    </div>
  </div>
</template>
