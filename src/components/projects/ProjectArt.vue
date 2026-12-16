<script setup lang="ts">
import { useI18n } from 'vue-i18n'

const props = withDefaults(
  defineProps<{
    title: string
    caption?: string
    src?: string
  }>(),
  {
    caption: undefined,
    src: undefined,
  },
)

const { t } = useI18n()
</script>

<template>
  <div class="border-outline-variant bg-surface-container-low relative aspect-video overflow-hidden rounded-md border">
    <img
      v-if="props.src"
      :src="props.src"
      :alt="props.caption ?? props.title"
      class="absolute inset-0 h-full w-full object-cover"
      loading="lazy"
      decoding="async"
    >
    <div
      v-else
      class="absolute inset-0 flex flex-col items-center justify-center gap-2 p-4 text-center"
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="28"
        height="28"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.5"
        stroke-linecap="round"
        stroke-linejoin="round"
        class="text-on-surface-variant"
        aria-hidden="true"
      >
        <rect
          x="3"
          y="3"
          width="18"
          height="18"
          rx="2"
        />
        <circle
          cx="8.5"
          cy="8.5"
          r="1.5"
        />
        <path d="m21 15-5-5L5 21" />
      </svg>
      <span class="text-on-surface-variant text-label-small font-medium tracking-wide uppercase">
        {{ t('projects.art.placeholder') }}
      </span>
      <span class="text-on-surface-variant line-clamp-2 max-w-[18rem] text-body-small">
        {{ props.caption ?? props.title }}
      </span>
    </div>
  </div>
</template>
