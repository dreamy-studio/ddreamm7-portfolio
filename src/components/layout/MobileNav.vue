<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, type RouteLocationRaw } from 'vue-router'
import { useI18n } from 'vue-i18n'
import LocaleSwitcher from '@/components/ui/LocaleSwitcher.vue'
import ThemeToggle from '@/components/ui/ThemeToggle.vue'
import AccentPicker from '@/components/ui/AccentPicker.vue'

const { t } = useI18n()
const route = useRoute()
const open = ref(false)

const sections: readonly { to: RouteLocationRaw; key: string }[] = [
  { to: { name: 'home', hash: '#about' }, key: 'about' },
  { to: { name: 'skills' }, key: 'skills' },
  { to: { name: 'projects' }, key: 'projects' },
  { to: { name: 'experience' }, key: 'experience' },
  { to: { name: 'contact' }, key: 'contact' },
]

watch(
  () => route.fullPath,
  () => {
    open.value = false
  },
)

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && open.value) open.value = false
}

onMounted(() => document.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => document.removeEventListener('keydown', onKeydown))
</script>

<template>
  <div class="md:hidden">
    <button
      type="button"
      :aria-expanded="open"
      aria-controls="mobile-nav"
      :aria-label="open ? t('nav.close') : t('nav.menu')"
      class="border-ctp-surface1 bg-ctp-surface0/80 text-ctp-text hover:border-accent focus-visible:border-accent flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border transition-colors"
      @click="open = !open"
    >
      <span
        class="relative block h-4 w-5"
        aria-hidden="true"
      >
        <span
          class="bg-ctp-text absolute left-0 h-0.5 w-full rounded-full transition-all"
          :class="open ? 'top-2 rotate-45' : 'top-1'"
        />
        <span
          class="bg-ctp-text absolute top-2 left-0 h-0.5 w-full rounded-full transition-opacity"
          :class="open ? 'opacity-0' : 'opacity-100'"
        />
        <span
          class="bg-ctp-text absolute left-0 h-0.5 w-full rounded-full transition-all"
          :class="open ? 'top-2 -rotate-45' : 'top-3'"
        />
      </span>
    </button>

    <div
      v-show="open"
      id="mobile-nav"
      class="border-ctp-surface0/60 bg-ctp-base absolute inset-x-0 top-full z-50 border-b shadow-lg"
    >
      <nav class="flex flex-col p-4">
        <RouterLink
          v-for="s in sections"
          :key="s.key"
          :to="s.to"
          :aria-current="route.name === s.key ? 'page' : undefined"
          class="text-ctp-subtext1 hover:text-accent rounded-md px-3 py-2.5 text-sm font-medium transition-colors"
          @click="open = false"
        >
          {{ t(`nav.items.${s.key}`) }}
        </RouterLink>
      </nav>

      <div class="border-ctp-surface0/60 flex items-center gap-2 border-t p-4">
        <LocaleSwitcher />
        <ThemeToggle />
        <AccentPicker />
      </div>
    </div>
  </div>
</template>
