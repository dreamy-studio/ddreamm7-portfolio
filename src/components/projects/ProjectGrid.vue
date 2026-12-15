<script setup lang="ts">
import type { Project } from '@/types'
import ProjectCard from '@/components/projects/ProjectCard.vue'

defineProps<{ items: Project[] }>()
</script>

<template>
  <div class="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
    <ProjectCard
      v-for="(project, index) in items"
      :key="project.slug"
      :project="project"
      :featured="index === 0"
      data-reveal
    />
  </div>
</template>
