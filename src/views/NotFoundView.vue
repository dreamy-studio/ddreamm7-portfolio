<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import AppButton from '@/components/ui/AppButton.vue'

const { t } = useI18n()
</script>

<template>
  <section class="section-container flex min-h-[60vh] flex-col items-center justify-center gap-6 text-center">
    <h1 class="text-display-medium font-bold text-on-surface sm:text-display-large">
      {{ t('notFound.title') }}
    </h1>
    <p class="text-on-surface-variant text-body-large">
      {{ t('notFound.message') }}
    </p>
    <AppButton
      variant="filled"
      size="lg"
      :to="{ name: 'home' }"
    >
      {{ t('notFound.back') }}
    </AppButton>
  </section>
</template>
