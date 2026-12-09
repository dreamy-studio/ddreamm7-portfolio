<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { profile } from '@/data/profile'
import GradientButton from '@/components/ui/GradientButton.vue'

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
        class="border-ctp-surface1 bg-ctp-surface0/60 text-ctp-subtext1 inline-flex w-fit items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium"
      >
        <span class="bg-accent block h-2 w-2 animate-pulse rounded-full" />
        {{ profile.location }}
      </span>

      <h1
        data-reveal
        class="text-4xl leading-[1.05] font-extrabold tracking-tight break-words sm:text-5xl md:text-7xl lg:text-8xl"
      >
        <span
          class="from-accent via-accent to-accent-strong bg-gradient-to-br bg-clip-text text-transparent"
        >
          {{ t('hero.greeting', { name: profile.displayName }) }}
        </span>
      </h1>

      <p
        data-reveal
        class="text-ctp-subtext1 max-w-3xl text-lg sm:text-xl md:text-2xl"
      >
        {{ t('hero.tagline') }}
      </p>

      <div
        data-reveal
        class="flex flex-wrap items-center gap-3"
      >
        <GradientButton
          variant="primary"
          size="lg"
          :to="{ name: 'contact' }"
        >
          {{ t('hero.ctaContact') }}
        </GradientButton>
        <GradientButton
          variant="outline"
          size="lg"
          :to="{ name: 'projects' }"
        >
          {{ t('nav.items.projects') }}
        </GradientButton>
      </div>

      <div
        data-reveal
        class="text-accent mt-6 flex items-center gap-2 self-center text-xs tracking-[0.3em] uppercase sm:self-start"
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
