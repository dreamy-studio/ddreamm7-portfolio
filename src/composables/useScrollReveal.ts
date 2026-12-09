import { onMounted, nextTick, watch, type Ref } from 'vue'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useReducedMotion } from '@/composables/useReducedMotion'

gsap.registerPlugin(ScrollTrigger)

export interface UseScrollRevealOptions {
  selector?: string
  y?: number
  duration?: number
  stagger?: number
  start?: string
}

export function useScrollReveal(
  root: Ref<HTMLElement | null>,
  options: UseScrollRevealOptions = {},
): void {
  const reducedMotion = useReducedMotion()
  const selector = options.selector ?? '[data-reveal]'
  const y = options.y ?? 32
  const duration = options.duration ?? 0.8
  const stagger = options.stagger ?? 0.08
  const start = options.start ?? 'top 85%'

  let ctx: gsap.Context | null = null

  const cleanup = () => {
    if (ctx) {
      ctx.revert()
      ctx = null
    }
  }

  const setup = () => {
    cleanup()
    const el = root.value
    if (!el) return

    const targets = Array.from(el.querySelectorAll<HTMLElement>(selector))
    if (targets.length === 0) return

    if (reducedMotion.value) {
      gsap.set(targets, { clearProps: 'opacity,transform' })
      return
    }

    ctx = gsap.context(() => {
      gsap.set(targets, { opacity: 0, y })
      ScrollTrigger.batch(targets, {
        start,
        once: true,
        onEnter: (batch) => {
          gsap.to(batch, {
            opacity: 1,
            y: 0,
            duration,
            ease: 'power2.out',
            stagger,
          })
        },
      })
    }, el)

    void nextTick(() => {
      ScrollTrigger.refresh()
    })
  }

  onMounted(() => {
    setup()
  })

  watch(reducedMotion, () => {
    setup()
  })
}
