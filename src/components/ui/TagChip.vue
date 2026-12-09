<script setup lang="ts">
interface Props {
  label: string
  url?: string
}

const props = defineProps<Props>()

const chipClass =
  'border-ctp-surface2 bg-ctp-surface0/60 text-ctp-subtext1 hover:border-accent hover:text-accent inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors'
</script>

<template>
  <component
    :is="props.url ? 'a' : 'span'"
    v-bind="props.url ? { href: props.url, target: '_blank', rel: 'noopener noreferrer' } : {}"
    data-cursor-hover
    :class="chipClass"
  >
    {{ props.label }}
  </component>
</template>
