import { onMounted, onBeforeUnmount, readonly, ref, type Ref } from 'vue'

export function useScrollProgress(): Readonly<Ref<number>> {
  const progress = ref(0)
  let rafId = 0

  const update = () => {
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
    const value = window.scrollY / max
    progress.value = Math.min(1, Math.max(0, value))
  }

  const onScroll = () => {
    if (rafId) return
    rafId = window.requestAnimationFrame(() => {
      rafId = 0
      update()
    })
  }

  onMounted(() => {
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', update, { passive: true })
  })

  onBeforeUnmount(() => {
    window.removeEventListener('scroll', onScroll)
    window.removeEventListener('resize', update)
    if (rafId) {
      window.cancelAnimationFrame(rafId)
      rafId = 0
    }
  })

  return readonly(progress)
}
