<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import SectionHeading from '@/components/ui/SectionHeading.vue'
import SocialIconLink from '@/components/ui/SocialIconLink.vue'
const { t } = useI18n()
</script>

<template>
  <section
    id="contact"
    class="flex min-h-[calc(100dvh-var(--header-h))] w-full items-center py-16"
    aria-label="Contact"
  >
    <div
      class="flex flex-col items-center gap-8 text-center section-container"
    >
      <div data-reveal>
        <SectionHeading
          :level="1"
          shimmer
        >
          {{ t('contact.heading') }}
        </SectionHeading>
      </div>

      <p
        data-reveal
        class="text-ctp-subtext1 max-w-2xl text-xl sm:text-2xl"
      >
        {{ t('contact.intro') }}
      </p>

      <div
        data-reveal
        class="mt-4 flex flex-wrap justify-center gap-3"
      >
        <SocialIconLink />
      </div>
    </div>
  </section>
</template>
