<script setup lang="ts">
import { onMounted } from 'vue'
import { useHead } from '@unhead/vue'
import { inject } from '@vercel/analytics'
import { injectSpeedInsights } from '@vercel/speed-insights'
import AppLayout from '@/components/layout/AppLayout.vue'
import CustomCursor from '@/components/ui/CustomCursor.vue'
import { useLocale } from '@/composables/useLocale'

const { locale } = useLocale()
useHead({ htmlAttrs: { lang: () => locale.value } })

onMounted(() => {
  inject()
  injectSpeedInsights()
})
</script>

<template>
  <AppLayout />
  <CustomCursor />
</template>
