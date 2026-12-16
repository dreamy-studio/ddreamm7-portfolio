<script setup lang="ts">
import { computed } from 'vue'

interface Props {
  variant?: 'filled' | 'elevated' | 'outlined'
  interactive?: boolean
  as?: string
}

const props = withDefaults(defineProps<Props>(), {
  variant: 'filled',
  interactive: false,
  as: 'div',
})

const variantClass = computed(() => {
  switch (props.variant) {
    case 'elevated':
      return 'bg-surface-container-low shadow-elevation-1'
    case 'outlined':
      return 'bg-surface-container-lowest border border-outline-variant'
    default:
      return 'bg-surface-container'
  }
})

const classes = computed(() => [
  'rounded-md p-4 sm:p-6 text-on-surface',
  variantClass.value,
  props.interactive ? 'state-layer transition-[border-color,box-shadow] duration-200 hover:border-outline' : '',
])
</script>

<template>
  <component
    :is="as"
    :class="classes"
  >
    <slot />
  </component>
</template>
