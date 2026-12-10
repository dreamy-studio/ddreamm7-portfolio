import { onBeforeUnmount, watch, type Ref } from 'vue'

export function useDeckSnap(enabled: Ref<boolean>): void {
  watch(
    enabled,
    (value) => {
      if (typeof document === 'undefined') return
      document.documentElement.classList.toggle('is-deck', value)
    },
    { immediate: true, flush: 'sync' },
  )

  onBeforeUnmount(() => {
    if (typeof document === 'undefined') return
    document.documentElement.classList.remove('is-deck')
  })
}
