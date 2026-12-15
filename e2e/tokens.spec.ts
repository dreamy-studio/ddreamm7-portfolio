import { expect, test } from './fixtures'

const ACCENTS = [
  'rosewater',
  'flamingo',
  'pink',
  'mauve',
  'red',
  'maroon',
  'peach',
  'yellow',
  'green',
  'teal',
  'sky',
  'sapphire',
  'blue',
  'lavender',
] as const

const FLAVORS = ['mocha', 'latte'] as const

function contrastRatio(fg: [number, number, number], bg: [number, number, number]): number {
  const lum = ([r, g, b]: [number, number, number]) => {
    const toLinear = (v: number) => {
      const s = v / 255
      return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
    }
    const [rl, gl, bl] = [toLinear(r), toLinear(g), toLinear(b)]
    return 0.2126 * rl + 0.7152 * gl + 0.0722 * bl
  }
  const l1 = lum(fg)
  const l2 = lum(bg)
  const lighter = Math.max(l1, l2)
  const darker = Math.min(l1, l2)
  return (lighter + 0.05) / (darker + 0.05)
}

test.describe('design tokens', () => {
  test('on-surface has >= 4.5:1 contrast on surface for every accent and flavor', async ({ page }) => {
    await page.goto('/')
    for (const flavor of FLAVORS) {
      for (const accent of ACCENTS) {
        const ratio = await page.evaluate(({ flavor, accent }) => {
          const root = document.documentElement
          root.classList.toggle('mocha', flavor === 'mocha')
          root.classList.toggle('latte', flavor === 'latte')
          root.style.setProperty('--accent', `var(--catppuccin-color-${accent})`)

          const probe = document.createElement('div')
          probe.style.background = 'var(--md-sys-color-surface)'
          probe.style.color = 'var(--md-sys-color-on-surface)'
          probe.textContent = 'probe'
          document.body.appendChild(probe)
          const cs = getComputedStyle(probe)
          const bg = cs.backgroundColor
          const fg = cs.color
          probe.remove()

          const toRgb = (value: string): [number, number, number] => {
            const ctx = document.createElement('canvas').getContext('2d')!
            ctx.clearRect(0, 0, 1, 1)
            ctx.fillStyle = '#000'
            ctx.fillStyle = value
            const normalized = ctx.fillStyle
            ctx.fillRect(0, 0, 1, 1)
            const data = ctx.getImageData(0, 0, 1, 1).data
            // getImageData gives srgb bytes; this is what we want for WCAG contrast.
            // normalized read ensures the browser parsed the color.
            void normalized
            return [data[0] ?? 0, data[1] ?? 0, data[2] ?? 0]
          }

          return { bg: toRgb(bg), fg: toRgb(fg) }
        }, { flavor, accent })

        const got = contrastRatio(ratio.fg, ratio.bg)
        expect(got, `surface/on-surface ${flavor} ${accent} was ${got.toFixed(2)}`).toBeGreaterThanOrEqual(4.5)
      }
    }
  })

  test('on-primary-container has >= 4.5:1 contrast on primary-container for every accent and flavor', async ({ page }) => {
    await page.goto('/')
    for (const flavor of FLAVORS) {
      for (const accent of ACCENTS) {
        const ratio = await page.evaluate(({ flavor, accent }) => {
          const root = document.documentElement
          root.classList.toggle('mocha', flavor === 'mocha')
          root.classList.toggle('latte', flavor === 'latte')
          root.style.setProperty('--accent', `var(--catppuccin-color-${accent})`)

          const probe = document.createElement('div')
          probe.style.background = 'var(--md-sys-color-primary-container)'
          probe.style.color = 'var(--md-sys-color-on-primary-container)'
          probe.textContent = 'probe'
          document.body.appendChild(probe)
          const cs = getComputedStyle(probe)
          const bg = cs.backgroundColor
          const fg = cs.color
          probe.remove()

          const toRgb = (value: string): [number, number, number] => {
            const ctx = document.createElement('canvas').getContext('2d')!
            ctx.clearRect(0, 0, 1, 1)
            ctx.fillStyle = '#000'
            ctx.fillStyle = value
            const normalized = ctx.fillStyle
            ctx.fillRect(0, 0, 1, 1)
            const data = ctx.getImageData(0, 0, 1, 1).data
            void normalized
            return [data[0] ?? 0, data[1] ?? 0, data[2] ?? 0]
          }

          return { bg: toRgb(bg), fg: toRgb(fg) }
        }, { flavor, accent })

        const got = contrastRatio(ratio.fg, ratio.bg)
        expect(got, `primary-container/on-primary-container ${flavor} ${accent} was ${got.toFixed(2)}`).toBeGreaterThanOrEqual(4.5)
      }
    }
  })
})
