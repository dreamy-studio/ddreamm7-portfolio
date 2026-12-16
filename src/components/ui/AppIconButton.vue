<script setup lang="ts">
import { computed } from 'vue'
import type { RouteLocationRaw } from 'vue-router'

interface Props {
  label: string
  to?: RouteLocationRaw
  href?: string
  type?: 'button' | 'submit' | 'reset'
  selected?: boolean
  variant?: 'standard' | 'filled' | 'tonal'
}

const props = withDefaults(defineProps<Props>(), {
  type: 'button',
  selected: false,
  variant: 'standard',
  to: undefined,
  href: undefined,
})

const variantClass = computed(() => {
  switch (props.variant) {
    case 'filled':
      return 'bg-on-surface text-surface'
    case 'tonal':
      return 'bg-primary-container text-on-surface'
    default:
      return props.selected ? 'bg-primary-container text-on-surface' : 'bg-transparent text-on-surface-variant'
  }
})

const classes = computed(() => [
  'inline-flex size-11 min-h-11 min-w-11 items-center justify-center rounded-full transition-[background-color,color,border-color,opacity] duration-200 state-layer',
  variantClass.value,
])
</script>

<template>
  <RouterLink
    v-if="to"
    :to="to"
    :aria-label="label"
    :title="label"
    :class="classes"
  >
    <slot />
  </RouterLink>
  <a
    v-else-if="href"
    :href="href"
    :aria-label="label"
    :title="label"
    :class="classes"
    v-bind="$attrs"
  >
    <slot />
  </a>
  <button
    v-else
    :type="type"
    :aria-label="label"
    :title="label"
    :aria-pressed="selected || undefined"
    :class="classes"
  >
    <slot />
  </button>
</template>
