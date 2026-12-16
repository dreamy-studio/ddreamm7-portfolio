<script setup lang="ts">
import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import LocaleSwitcher from '@/components/ui/LocaleSwitcher.vue'
import ThemeToggle from '@/components/ui/ThemeToggle.vue'
import AccentPicker from '@/components/ui/AccentPicker.vue'
import AppIconButton from '@/components/ui/AppIconButton.vue'
import AppDialog from '@/components/ui/AppDialog.vue'
import { NAV_SECTIONS, isNavItemCurrent } from '@/router/nav'

const props = defineProps<{ activeSection?: string }>()

const { t } = useI18n()
const route = useRoute()
const open = ref(false)

watch(
  () => route.fullPath,
  () => {
    open.value = false
  },
)
</script>

<template>
  <div class="md:hidden">
    <AppIconButton
      data-testid="menu-toggle"
      :aria-expanded="open"
      aria-controls="mobile-nav"
      :label="open ? t('nav.close') : t('nav.menu')"
      @click="open = !open"
    >
      <span
        class="relative block h-4 w-5"
        aria-hidden="true"
      >
        <span
          class="bg-on-surface absolute left-0 h-0.5 w-full rounded-full transition-all"
          :class="open ? 'top-2 rotate-45' : 'top-1'"
        />
        <span
          class="bg-on-surface absolute top-2 left-0 h-0.5 w-full rounded-full transition-opacity"
          :class="open ? 'opacity-0' : 'opacity-100'"
        />
        <span
          class="bg-on-surface absolute left-0 h-0.5 w-full rounded-full transition-all"
          :class="open ? 'top-2 -rotate-45' : 'top-3'"
        />
      </span>
    </AppIconButton>

    <AppDialog
      :open="open"
      :label="t('nav.menu')"
      :close-label="t('nav.close')"
      anchored
      panel-id="mobile-nav"
      @close="open = false"
    >
      <nav class="flex flex-col p-4">
        <RouterLink
          v-for="s in NAV_SECTIONS"
          :key="s.key"
          :to="s.to"
          :aria-current="isNavItemCurrent(route, s.key, props.activeSection) ? 'page' : undefined"
          class="text-on-surface-variant state-layer rounded-full px-3 py-2.5 text-label-large font-medium transition-colors"
          :class="isNavItemCurrent(route, s.key, props.activeSection) ? 'text-on-surface bg-primary-container' : ''"
          @click="open = false"
        >
          {{ t(`nav.items.${s.key}`) }}
        </RouterLink>
      </nav>

      <div class="border-outline-variant flex items-center gap-1 border-t p-4">
        <LocaleSwitcher />
        <ThemeToggle />
        <AccentPicker />
      </div>
    </AppDialog>
  </div>
</template>
