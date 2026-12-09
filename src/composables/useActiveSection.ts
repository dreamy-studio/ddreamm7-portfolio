import { nextTick, onBeforeUnmount, onMounted, readonly, ref, type Ref } from 'vue'

/**
 * Tracks which of the given section ids currently sits in the middle band of the
 * viewport, so the header can mark the matching nav item as current.
 *
 * Sections can arrive after mount (the routed view is rendered by a nested
 * `<RouterView>`), so the observed set is re-synced whenever the DOM changes.
 */
export function useActiveSection(ids: readonly string[]): Readonly<Ref<string>> {
  const current = ref('')
  let observer: IntersectionObserver | null = null
  let mutations: MutationObserver | null = null
  const observed = new Set<Element>()

  const sync = () => {
    if (!observer) return

    for (const el of observed) {
      if (!el.isConnected) {
        observer.unobserve(el)
        observed.delete(el)
      }
    }

    for (const id of ids) {
      const el = document.getElementById(id)
      if (!el || observed.has(el)) continue
      observer.observe(el)
      observed.add(el)
    }
  }

  onMounted(() => {
    const visible = new Map<string, number>()

    observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const id = entry.target.id
          if (entry.isIntersecting) visible.set(id, entry.intersectionRatio)
          else visible.delete(id)
        }

        let best = ''
        let bestRatio = 0
        for (const [id, ratio] of visible) {
          if (ratio >= bestRatio) {
            best = id
            bestRatio = ratio
          }
        }

        if (best) current.value = best
      },
      { rootMargin: '-45% 0px -45% 0px', threshold: 0 },
    )

    sync()

    mutations = new MutationObserver(sync)
    mutations.observe(document.body, { childList: true, subtree: true })

    void nextTick(sync)
  })

  onBeforeUnmount(() => {
    mutations?.disconnect()
    mutations = null
    observer?.disconnect()
    observer = null
    observed.clear()
  })

  return readonly(current)
}
