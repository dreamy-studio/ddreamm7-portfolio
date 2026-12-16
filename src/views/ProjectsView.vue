<script setup lang="ts">
import { useTemplateRef } from 'vue'
import ProjectsSection from '@/components/sections/ProjectsSection.vue'
import { useScrollReveal } from '@/composables/useScrollReveal'

const root = useTemplateRef<HTMLElement>('root')
useScrollReveal(root)
</script>

<template>
  <div ref="root">
    <ProjectsSection :level="1" />
  </div>
</template>
