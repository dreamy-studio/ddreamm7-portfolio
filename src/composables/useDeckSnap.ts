import { onBeforeUnmount, watch, type Ref } from 'vue'

export function useDeckSnap(enabled: Ref<boolean>): void {
  watch(
    enabled,
    (value) => {
      document.documentElement.classList.toggle('is-deck', value)
    },
    { immediate: true, flush: 'sync' },
  )

  onBeforeUnmount(() => {
    document.documentElement.classList.remove('is-deck')
  })
}
