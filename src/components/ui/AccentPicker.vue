<script setup lang="ts">
import { computed, ref } from 'vue'
import { onClickOutside, onKeyStroke } from '@vueuse/core'
import { useI18n } from 'vue-i18n'
import { useAccent } from '@/composables/useAccent'
import { accents } from '@/data/accents'
import AppIconButton from '@/components/ui/AppIconButton.vue'
import type { AccentId } from '@/types'

const { t } = useI18n()
const { accent, set } = useAccent()

const open = ref(false)
const root = ref<HTMLElement | null>(null)

onClickOutside(root, () => (open.value = false))
onKeyStroke('Escape', () => (open.value = false))

function pick(id: AccentId) {
  set(id)
  open.value = false
}

const swatches = computed(() =>
  accents.map((a) => ({
    id: a.id,
    label: t(`accents.${a.id}`),
    color: a.color,
    isActive: a.id === accent.value,
  })),
)

const currentSwatch = computed(() => accents.find((a) => a.id === accent.value)?.color)
</script>

<template>
  <div
    ref="root"
    class="relative"
  >
    <AppIconButton
      :label="t('header.accent')"
      :aria-expanded="open"
      aria-haspopup="dialog"
      @click="open = !open"
    >
      <span
        class="ring-outline-variant block size-5 rounded-full ring-2 transition-all duration-300"
        :style="{ backgroundColor: currentSwatch }"
      />
    </AppIconButton>

    <Transition
      enter-active-class="transition duration-150 ease-out"
      enter-from-class="opacity-0 scale-95"
      enter-to-class="opacity-100 scale-100"
      leave-active-class="transition duration-100 ease-in"
      leave-from-class="opacity-100 scale-100"
      leave-to-class="opacity-0 scale-95"
    >
      <div
        v-if="open"
        role="dialog"
        :aria-label="t('header.accent')"
        class="border-outline-variant bg-surface-container-high absolute top-full right-0 z-[100] mt-2 w-64 origin-top-right rounded-md border p-3 shadow-elevation-2"
      >
        <div class="text-on-surface-variant mb-2 px-1 text-label-medium font-semibold tracking-wider uppercase">
          {{ t('header.accent') }}
        </div>
        <div class="grid grid-cols-7 gap-2">
          <button
            v-for="s in swatches"
            :key="s.id"
            type="button"
            data-cursor-hover
            :aria-label="s.label"
            :aria-pressed="s.isActive"
            :title="s.label"
            class="state-layer ring-outline-variant relative flex aspect-square cursor-pointer items-center justify-center rounded-full ring-1 transition-transform hover:scale-110 focus-visible:scale-110"
            :class="s.isActive ? 'ring-primary ring-2' : ''"
            :style="{ backgroundColor: s.color }"
            @click="pick(s.id)"
          >
            <svg
              v-if="s.isActive"
              xmlns="http://www.w3.org/2000/svg"
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="3"
              stroke-linecap="round"
              stroke-linejoin="round"
              class="text-surface"
              aria-hidden="true"
            >
              <path d="M20 6 9 17l-5-5" />
            </svg>
          </button>
        </div>
      </div>
    </Transition>
  </div>
</template>
