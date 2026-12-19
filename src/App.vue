<script setup lang="ts">
import { Analytics } from '@vercel/analytics/vue'
import { SpeedInsights } from '@vercel/speed-insights/vue'
import AppLayout from '@/components/layout/AppLayout.vue'
import CustomCursor from '@/components/ui/CustomCursor.vue'
</script>

<template>
  <AppLayout />
  <CustomCursor />
  <Analytics />
  <SpeedInsights />
</template>
