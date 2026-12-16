<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import SectionHeading from '@/components/ui/SectionHeading.vue'
import TypewriterText from '@/components/ui/TypewriterText.vue'
import AppButton from '@/components/ui/AppButton.vue'

const { tm, t, locale } = useI18n()

const paragraphs = computed(() => tm('about.bio') as string[])

const typewriterText = computed(() => (locale.value === 'es' ? 'Amo programar.' : 'I love coding.'))

function isHtml(p: string): boolean {
  return p.includes('<')
}

function isTypewriter(p: string): boolean {
  return p === ''
}
</script>

<template>
  <section
    id="about"
    class="deck-section relative w-full overflow-hidden"
    aria-label="About"
  >
    <div class="relative z-10 flex flex-col justify-center section-container">
      <div class="flex flex-col gap-4 sm:gap-6">
        <div data-reveal>
          <SectionHeading>
            {{ t('about.heading') }}
          </SectionHeading>
        </div>

        <div class="text-on-surface-variant flex flex-col gap-4 text-body-large leading-relaxed sm:text-title-medium">
          <template
            v-for="(p, i) in paragraphs"
            :key="i"
          >
            <p
              v-if="isTypewriter(p)"
              data-reveal
              class="text-2xl font-bold"
            >
              <TypewriterText :text="typewriterText" />
            </p>
            <p
              v-else-if="isHtml(p)"
              data-reveal
              v-html="p"
            />
            <p
              v-else
              data-reveal
            >
              {{ p }}
            </p>
          </template>
        </div>

        <div
          class="mt-10 flex flex-wrap gap-3"
          data-reveal
        >
          <AppButton
            variant="filled"
            :to="{ name: 'projects' }"
          >
            {{ t('nav.items.projects') }}
          </AppButton>
          <AppButton
            variant="outlined"
            :to="{ name: 'home', hash: '#contact' }"
          >
            {{ t('nav.items.contact') }}
          </AppButton>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
:deep(.bio-link-osu),
:deep(.bio-link-catppuccin) {
  color: var(--md-sys-color-on-surface);
  text-decoration: underline;
  text-decoration-color: var(--md-sys-color-primary);
  text-decoration-thickness: 2px;
  text-underline-offset: 3px;
  font-weight: 700;
}
</style>
