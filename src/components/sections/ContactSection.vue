<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import SectionHeading from '@/components/ui/SectionHeading.vue'
import SocialIconLink from '@/components/ui/SocialIconLink.vue'
import AppCard from '@/components/ui/AppCard.vue'

const { t } = useI18n()
</script>

<template>
  <section
    id="contact"
    class="flex min-h-[calc(100dvh-var(--header-h))] w-full items-center py-16"
    aria-label="Contact"
  >
    <div class="section-container">
      <AppCard
        variant="filled"
        class="flex flex-col items-center gap-8 text-center"
      >
        <div data-reveal>
          <SectionHeading :level="1">
            {{ t('contact.heading') }}
          </SectionHeading>
        </div>

        <p
          data-reveal
          class="text-on-surface-variant max-w-2xl text-title-large"
        >
          {{ t('contact.intro') }}
        </p>

        <div
          data-reveal
          class="mt-4 flex flex-wrap justify-center gap-2"
        >
          <SocialIconLink />
        </div>
      </AppCard>
    </div>
  </section>
</template>
