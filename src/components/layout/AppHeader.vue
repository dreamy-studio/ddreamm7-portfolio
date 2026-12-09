<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { useRoute, type RouteLocationRaw } from 'vue-router'
import LocaleSwitcher from '@/components/ui/LocaleSwitcher.vue'
import ThemeToggle from '@/components/ui/ThemeToggle.vue'
import AccentPicker from '@/components/ui/AccentPicker.vue'
import MobileNav from '@/components/layout/MobileNav.vue'

const props = defineProps<{ activeSection?: string }>()

const { t } = useI18n()
const route = useRoute()

const sections: readonly { to: RouteLocationRaw; key: string }[] = [
  { to: { name: 'home', hash: '#about' }, key: 'about' },
  { to: { name: 'skills' }, key: 'skills' },
  { to: { name: 'projects' }, key: 'projects' },
  { to: { name: 'experience' }, key: 'experience' },
  { to: { name: 'contact' }, key: 'contact' },
]

function isCurrent(key: string): boolean {
  if (route.name === key) return true
  if (key === 'about' && route.name === 'home' && props.activeSection === 'about') return true
  if (key === 'projects' && route.name === 'project') return true
  return false
}
</script>

<template>
  <header
    class="border-ctp-surface0/60 bg-ctp-base/85 sticky top-0 z-[100] flex items-center justify-between gap-3 border-b px-4 backdrop-blur-md sm:px-6 md:px-8 lg:px-12"
    style="height: var(--header-h)"
  >
    <RouterLink
      :to="{ name: 'home' }"
      :aria-label="t('nav.items.hero')"
      class="group hover:text-accent flex items-center gap-2 font-mono text-sm font-bold tracking-tight transition-colors"
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 48 48"
        class="h-8 w-8 rounded-lg"
        fill="currentColor"
      >
        <path
          d="M40.8 7.2c6.4 8.6 5.2 21.9-3.4 30.5s-21.9 9.8-30.5 3.4c9.4 9.4 24.5 9.4 33.9 0s9.4-24.5 0-33.9z"
        />
        <path
          d="M40.8 7.2c.4 7.2-3 16.6-10.2 23.8s-16.6 10.5-23.8 10.2c8.3 4.8 20.6 3.1 28.8-5.1s10-20.5 5.2-28.9z"
        />
        <path
          d="M28.9 18.2c.3-.1.6 0 .8.2s.3.5.2.8l-1.8 4.2 3 3.4c.2.2.3.6.1.8s-.4.4-.7.4l-4.6-.4-2.3 4c-.2.2-.5.4-.8.3-.3 0-.5-.3-.6-.6l-1-4.5-4.5-1c-.3-.1-.5-.3-.6-.6s.1-.6.4-.8l4-2.3-.4-4.6c0-.3.1-.6.4-.7s.6-.1.8.1l3.4 3 4.2-1.8z"
        />
        <path
          d="M40.8 7.2c-8.3-4.8-20.6-3.1-28.8 5.1s-10 20.5-5.2 28.9c-.4-7.2 3-16.6 10.2-23.8s16.6-10.5 23.8-10.2z"
        />
        <path
          d="M40.8 7.2c-9.4-9.4-24.5-9.4-33.9 0s-9.4 24.5 0 33.9c-6.4-8.6-5.2-21.9 3.4-30.5s21.9-9.8 30.5-3.4z"
        />
      </svg>
    </RouterLink>

    <nav
      class="hidden items-center gap-1 md:flex"
      :aria-label="t('nav.items.hero')"
    >
      <RouterLink
        v-for="s in sections"
        :key="s.key"
        :to="s.to"
        :aria-current="isCurrent(s.key) ? 'page' : undefined"
        class="hover:text-accent relative rounded-md px-3 py-1.5 text-sm font-medium transition-colors"
        :class="isCurrent(s.key) ? 'text-accent' : 'text-ctp-subtext1'"
      >
        {{ t(`nav.items.${s.key}`) }}
      </RouterLink>
    </nav>

    <div class="hidden items-center gap-2 md:flex">
      <LocaleSwitcher />
      <ThemeToggle />
      <AccentPicker />
    </div>

    <MobileNav class="md:hidden" />
  </header>
</template>

<style scoped>
nav a::after {
  content: '';
  position: absolute;
  inset-inline: 0.75rem;
  bottom: 0;
  height: 2px;
  background-color: var(--accent);
  transform: scaleX(0);
  transform-origin: center;
  transition: transform 0.3s ease;
}
nav a[aria-current='page']::after {
  transform: scaleX(1);
}
</style>
