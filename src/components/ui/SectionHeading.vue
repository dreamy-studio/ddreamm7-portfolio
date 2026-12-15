<script setup lang="ts">
withDefaults(defineProps<{ eyebrow?: string; level?: 1 | 2 | 3 }>(), {
  eyebrow: '',
  level: 2,
})
</script>

<template>
  <div class="flex flex-col gap-3">
    <div
      v-if="eyebrow"
      class="flex items-center gap-3"
    >
      <span class="bg-primary h-[2px] w-12 rounded-full" />
      <span class="text-on-surface-variant text-label-large font-semibold tracking-[0.2em] uppercase">
        {{ eyebrow }}
      </span>
    </div>
    <component
      :is="`h${level}`"
      class="text-on-surface text-headline-medium font-bold tracking-tight sm:text-headline-large"
    >
      <slot />
    </component>
  </div>
</template>
