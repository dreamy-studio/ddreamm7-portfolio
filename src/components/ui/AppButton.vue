<script setup lang="ts">
import { computed } from 'vue'
import type { RouteLocationRaw } from 'vue-router'

interface Props {
  variant?: 'filled' | 'tonal' | 'outlined' | 'text'
  size?: 'sm' | 'md' | 'lg'
  to?: RouteLocationRaw
  href?: string
  type?: 'button' | 'submit' | 'reset'
  disabled?: boolean
  block?: boolean
  ariaLabel?: string
}

const props = withDefaults(defineProps<Props>(), {
  variant: 'filled',
  size: 'md',
  type: 'button',
  disabled: false,
  block: false,
  to: undefined,
  href: undefined,
  ariaLabel: undefined,
})

const sizeClass = computed(() => {
  switch (props.size) {
    case 'sm':
      return 'h-8 px-3 text-label-large'
    case 'lg':
      return 'h-12 px-6 text-label-large'
    default:
      return 'h-10 px-4 text-label-large'
  }
})

const variantClass = computed(() => {
  switch (props.variant) {
    case 'tonal':
      return 'bg-primary-container text-on-surface'
    case 'outlined':
      return 'border border-outline bg-surface text-on-surface'
    case 'text':
      return 'bg-transparent text-on-surface'
    default:
      return 'bg-on-surface text-surface'
  }
})

const classes = computed(() => [
  'inline-flex items-center justify-center gap-2 rounded-full font-medium transition-[background-color,color,border-color,box-shadow,opacity] duration-200 select-none',
  sizeClass.value,
  variantClass.value,
  props.block ? 'w-full' : '',
  props.disabled ? 'pointer-events-none opacity-[0.38]' : 'state-layer cursor-pointer',
])
</script>

<template>
  <RouterLink
    v-if="to"
    :to="to"
    :aria-label="ariaLabel"
    :class="classes"
    :aria-disabled="disabled || undefined"
    :tabindex="disabled ? -1 : undefined"
  >
    <slot />
  </RouterLink>
  <a
    v-else-if="href"
    :href="href"
    :aria-label="ariaLabel"
    :class="classes"
    :aria-disabled="disabled || undefined"
    :tabindex="disabled ? -1 : undefined"
  >
    <slot />
  </a>
  <button
    v-else
    :type="type"
    :aria-label="ariaLabel"
    :class="classes"
    :disabled="disabled"
  >
    <slot />
  </button>
</template>
