<script setup lang="ts">
import { projects } from '@/data/projects'
import ProjectCard from '@/components/projects/ProjectCard.vue'
</script>

<template>
  <div class="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
    <ProjectCard
      v-for="project in projects"
      :key="project.slug"
      :project="project"
      data-reveal
    />
  </div>
</template>
