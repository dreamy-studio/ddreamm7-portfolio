<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { profile } from '@/data/profile'
import AppButton from '@/components/ui/AppButton.vue'

const { t } = useI18n()
</script>

<template>
  <section
    id="hero"
    class="deck-section relative flex w-full items-center overflow-hidden"
    aria-label="Hero"
  >
    <div class="section-container relative z-10 flex flex-col gap-8">
      <span
        data-reveal
        class="border-outline-variant bg-surface-container text-on-surface-variant inline-flex w-fit items-center gap-2 rounded-full border px-3 py-1 text-label-medium font-medium"
      >
        <span class="bg-primary block h-2 w-2 animate-pulse rounded-full" />
        {{ profile.location }}
      </span>

      <h1
        data-reveal
        class="text-display-small sm:text-display-medium lg:text-display-large relative leading-[1.05] font-extrabold tracking-tight break-words text-on-surface"
      >
        <span
          aria-hidden="true"
          class="bg-accent/20 pointer-events-none absolute -inset-x-6 top-1/2 -z-10 h-24 -translate-y-1/2 rounded-full blur-3xl sm:h-32"
        />
        {{ t('hero.greeting', { name: profile.displayName }) }}
      </h1>

      <p
        data-reveal
        class="text-on-surface-variant max-w-3xl text-body-large sm:text-title-large"
      >
        {{ t('hero.tagline') }}
      </p>

      <div
        data-reveal
        class="flex flex-wrap items-center gap-3"
      >
        <AppButton
          variant="filled"
          size="lg"
          :to="{ name: 'home', hash: '#contact' }"
        >
          {{ t('hero.ctaContact') }}
        </AppButton>
        <AppButton
          variant="outlined"
          size="lg"
          :to="{ name: 'projects' }"
        >
          {{ t('nav.items.projects') }}
        </AppButton>
      </div>

      <div
        data-reveal
        class="text-on-surface-variant mt-6 flex items-center gap-2 self-center text-label-medium tracking-[0.3em] uppercase sm:self-start"
        :aria-label="t('hero.scroll')"
      >
        <span>{{ t('hero.scroll') }}</span>
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          class="nudge-down"
          aria-hidden="true"
        >
          <path d="M12 5v14M5 12l7 7 7-7" />
        </svg>
      </div>
    </div>
  </section>
</template>

<style scoped>
.nudge-down {
  animation: nudge-down 1.4s ease-in-out infinite;
}

@keyframes nudge-down {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(4px);
  }
}
</style>
