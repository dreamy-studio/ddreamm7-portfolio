<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'

interface Props {
  open: boolean
  /** Accessible name of the panel. */
  label: string
  /** Accessible name of the scrim close affordance. Required, because the site
   *  is bilingual and an English label would leak onto `/es`. */
  closeLabel: string
  /** Render as an anchored panel (no scrim/teleport centering). */
  anchored?: boolean
  panelId?: string
}

const props = withDefaults(defineProps<Props>(), {
  anchored: false,
  panelId: undefined,
})

const emit = defineEmits<{ close: [] }>()

const panel = ref<HTMLElement | null>(null)
let lastActive: HTMLElement | null = null
let previousOverflow = ''

function getFocusable(root: HTMLElement): HTMLElement[] {
  return Array.from(
    root.querySelectorAll<HTMLElement>(
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    ),
  ).filter((el) => !el.hasAttribute('disabled') && el.tabIndex !== -1)
}

function restoreFocus() {
  if (typeof document === 'undefined') return
  document.body.style.overflow = previousOverflow
  if (lastActive && document.contains(lastActive)) lastActive.focus()
}

function close() {
  emit('close')
}

function onKeydown(event: KeyboardEvent) {
  if (!props.open) return
  if (event.key === 'Escape') {
    event.preventDefault()
    close()
    return
  }
  if (event.key !== 'Tab' || !panel.value) return
  const focusable = getFocusable(panel.value)
  if (focusable.length === 0) {
    event.preventDefault()
    panel.value.focus()
    return
  }
  const first = focusable[0]!
  const last = focusable[focusable.length - 1]!
  const active = document.activeElement as HTMLElement | null
  if (event.shiftKey && active === first) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && active === last) {
    event.preventDefault()
    first.focus()
  }
}

watch(
  () => props.open,
  async (isOpen) => {
    if (typeof document === 'undefined') return
    if (isOpen) {
      lastActive = document.activeElement instanceof HTMLElement ? document.activeElement : null
      previousOverflow = document.body.style.overflow
      document.body.style.overflow = 'hidden'
      await nextTick()
      const focusable = panel.value ? getFocusable(panel.value) : []
      ;(focusable[0] ?? panel.value)?.focus()
      document.addEventListener('keydown', onKeydown)
    } else {
      document.removeEventListener('keydown', onKeydown)
      restoreFocus()
    }
  },
)

onBeforeUnmount(() => {
  if (typeof document === 'undefined') return
  document.removeEventListener('keydown', onKeydown)
  if (props.open) restoreFocus()
})
</script>

<template>
  <div
    v-if="open && anchored"
    :id="panelId"
    ref="panel"
    role="dialog"
    aria-modal="true"
    :aria-label="label"
    tabindex="-1"
    class="border-outline-variant bg-surface-container-high text-on-surface absolute inset-x-0 top-full z-50 border-b shadow-elevation-3 outline-none"
  >
    <slot />
  </div>

  <div
    v-else-if="open"
    class="fixed inset-0 z-[120]"
  >
    <button
      type="button"
      class="bg-scrim absolute inset-0"
      :aria-label="props.closeLabel"
      tabindex="-1"
      @click="close"
    />
    <div class="absolute inset-x-4 top-[calc(var(--header-h)+1rem)] mx-auto max-w-[28rem] sm:inset-x-auto">
      <div
        :id="panelId"
        ref="panel"
        role="dialog"
        aria-modal="true"
        :aria-label="label"
        tabindex="-1"
        class="bg-surface-container-high text-on-surface rounded-xl p-4 shadow-elevation-3 outline-none sm:p-6"
      >
        <slot />
      </div>
    </div>
  </div>
</template>
