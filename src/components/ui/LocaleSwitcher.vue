<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useLocale } from '@/composables/useLocale'
import AppIconButton from '@/components/ui/AppIconButton.vue'

const { t } = useI18n()
const { locale, toggle } = useLocale()

const label = computed(() =>
  locale.value === 'es' ? t('header.locale.toEn') : t('header.locale.toEs'),
)
</script>

<template>
  <AppIconButton
    :label="label"
    @click="toggle"
  >
    <span class="text-label-large font-bold">{{ locale.toUpperCase() }}</span>
  </AppIconButton>
</template>
