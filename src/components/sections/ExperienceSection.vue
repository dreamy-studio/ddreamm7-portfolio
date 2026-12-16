<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { experience } from '@/data/experience'
import SectionHeading from '@/components/ui/SectionHeading.vue'
import AppCard from '@/components/ui/AppCard.vue'

withDefaults(defineProps<{ level?: 1 | 2 | 3 }>(), { level: 1 })

const { t } = useI18n()
</script>

<template>
  <section
    id="experience"
    class="w-full py-16 sm:py-24"
    aria-label="Experience"
  >
    <div class="flex flex-col gap-6 sm:gap-10 section-container">
      <div data-reveal>
        <SectionHeading :level="level">
          {{ t('experience.heading') }}
        </SectionHeading>
      </div>

      <ol class="border-outline-variant relative ml-2 flex flex-col gap-6 border-l-2 pl-6 sm:ml-4 sm:gap-8 sm:pl-8">
        <li
          v-for="item in experience"
          :key="item.slug"
          data-reveal
          class="relative"
        >
          <span
            data-timeline-dot
            class="bg-primary ring-surface absolute top-6 -left-[33px] h-3.5 w-3.5 rounded-full ring-[3px] sm:-left-[41px] sm:h-4 sm:w-4 sm:ring-4"
            aria-hidden="true"
          />

          <AppCard
            variant="outlined"
            class="flex flex-col gap-1.5"
          >
            <span class="text-on-surface-variant text-label-medium font-semibold tracking-wider uppercase">
              {{ item.period }}
            </span>
            <h3 class="text-on-surface text-title-large font-semibold">
              {{ t(`experience.items.${item.slug}.role`) }}
            </h3>
            <p class="text-on-surface-variant text-title-small font-medium">
              {{ t(`experience.items.${item.slug}.org`) }}
            </p>
            <p class="text-on-surface-variant mt-1 text-body-medium leading-relaxed">
              {{ t(`experience.items.${item.slug}.description`) }}
            </p>
          </AppCard>
        </li>
      </ol>
    </div>
  </section>
</template>
