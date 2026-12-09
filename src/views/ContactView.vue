<script setup lang="ts">
import { useTemplateRef } from 'vue'
import ContactSection from '@/components/sections/ContactSection.vue'
import { useScrollReveal } from '@/composables/useScrollReveal'

const root = useTemplateRef<HTMLElement>('root')
useScrollReveal(root)
</script>

<template>
  <div ref="root">
    <ContactSection />
  </div>
</template>
