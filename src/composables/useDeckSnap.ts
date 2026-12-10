import { onBeforeUnmount, watch, type Ref } from 'vue'
import { isBrowser } from './isBrowser'

export function useDeckSnap(enabled: Ref<boolean>): void {
  watch(
    enabled,
    (value) => {
      if (!isBrowser) return
      document.documentElement.classList.toggle('is-deck', value)
    },
    { immediate: true, flush: 'sync' },
  )

  onBeforeUnmount(() => {
    if (!isBrowser) return
    document.documentElement.classList.remove('is-deck')
  })
}
