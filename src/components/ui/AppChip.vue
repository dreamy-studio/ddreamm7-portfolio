<script setup lang="ts">
interface Props {
  label: string
  href?: string
  selected?: boolean
  variant?: 'assist' | 'filter'
}

const props = withDefaults(defineProps<Props>(), {
  href: undefined,
  selected: false,
  variant: 'assist',
})
</script>

<template>
  <component
    :is="props.href ? 'a' : 'span'"
    v-bind="props.href ? { href: props.href, target: '_blank', rel: 'noopener noreferrer' } : {}"
    data-cursor-hover
    class="state-layer inline-flex h-8 items-center gap-2 rounded-sm border px-3 text-label-large font-medium transition-colors"
    :class="
      props.selected
        ? 'bg-primary-container text-on-surface border-transparent'
        : 'border-outline text-on-surface-variant bg-transparent'
    "
  >
    <svg
      v-if="props.selected && props.variant === 'filter'"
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
      <path d="M20 6 9 17l-5-5" />
    </svg>
    {{ props.label }}
  </component>
</template>
