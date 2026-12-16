<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { skillCategories } from '@/data/skills'
import SectionHeading from '@/components/ui/SectionHeading.vue'
import AppChip from '@/components/ui/AppChip.vue'
import AppCard from '@/components/ui/AppCard.vue'

withDefaults(defineProps<{ level?: 1 | 2 | 3 }>(), { level: 1 })

const { t } = useI18n()
</script>

<template>
  <section
    id="skills"
    class="w-full py-16 sm:py-24"
    aria-label="Skills"
  >
    <div class="flex flex-col gap-6 sm:gap-10 section-container">
      <div data-reveal>
        <SectionHeading :level="level">
          {{ t('skills.heading') }}
        </SectionHeading>
      </div>

      <div class="grid gap-3 sm:grid-cols-2 sm:gap-6">
        <AppCard
          v-for="cat in skillCategories"
          :key="cat.id"
          data-reveal
          variant="filled"
          class="flex flex-col gap-2.5 sm:gap-4"
        >
          <h3 class="text-on-surface flex items-center gap-2 text-title-medium font-semibold">
            <span class="bg-primary block h-1.5 w-1.5 rounded-full" />
            {{ t(`skills.categories.${cat.id}`) }}
          </h3>
          <div class="flex flex-wrap gap-2">
            <AppChip
              v-for="item in cat.items"
              :key="item.name"
              :label="item.name"
              :href="item.url"
            />
          </div>
        </AppCard>
      </div>
    </div>
  </section>
</template>
