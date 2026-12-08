<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import GradientButton from '@/components/ui/GradientButton.vue'

const { t } = useI18n()
</script>

<template>
  <section
    class="section-container flex min-h-[60vh] flex-col items-center justify-center gap-6 text-center"
  >
    <h1 class="text-6xl font-bold text-ctp-text sm:text-7xl">
      {{ t('notFound.title') }}
    </h1>
    <p class="text-ctp-subtext0 text-lg">
      {{ t('notFound.message') }}
    </p>
    <RouterLink :to="{ name: 'home' }">
      <GradientButton
        variant="primary"
        size="lg"
      >
        {{ t('notFound.back') }}
      </GradientButton>
    </RouterLink>
  </section>
</template>
