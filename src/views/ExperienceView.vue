<script setup lang="ts">
import { useTemplateRef } from 'vue'
import ExperienceSection from '@/components/sections/ExperienceSection.vue'
import { useScrollReveal } from '@/composables/useScrollReveal'

const root = useTemplateRef<HTMLElement>('root')
useScrollReveal(root)
</script>

<template>
  <div ref="root">
    <ExperienceSection />
  </div>
</template>
