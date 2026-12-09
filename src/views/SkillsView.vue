<script setup lang="ts">
import { useTemplateRef } from 'vue'
import SkillsSection from '@/components/sections/SkillsSection.vue'
import { useScrollReveal } from '@/composables/useScrollReveal'

const root = useTemplateRef<HTMLElement>('root')
useScrollReveal(root)
</script>

<template>
  <div ref="root">
    <SkillsSection />
  </div>
</template>
