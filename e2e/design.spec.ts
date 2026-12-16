import { expect, test } from './fixtures'

function parseRgb(value: string): [number, number, number] {
  const m = value.match(/rgba?\(([^)]+)\)/)
  if (!m) throw new Error(`not an rgb color: ${value}`)
  const parts = m[1]!.split(',').map((p) => Number.parseFloat(p.trim()))
  return [parts[0] ?? 0, parts[1] ?? 0, parts[2] ?? 0]
}

test.describe('design system', () => {
  test('filled button uses neutral surface/on-surface contrast and has visible focus ring', async ({ page }) => {
    await page.goto('/')
    const cta = page.getByRole('link', { name: /contact me|get in touch|contáctame/i }).first()
    await expect(cta).toBeVisible()

    const colors = await cta.evaluate((el) => {
      const cs = getComputedStyle(el)
      const body = getComputedStyle(document.body)
      return { bg: cs.backgroundColor, fg: cs.color, surface: body.backgroundColor, onSurface: body.color }
    })

    expect(parseRgb(colors.bg)).toEqual(parseRgb(colors.onSurface))
    expect(parseRgb(colors.fg)).toEqual(parseRgb(colors.surface))

    await page.keyboard.press('Tab')
    // Tab until the CTA is focused (it is early in tab order but not first on every page)
    for (let i = 0; i < 12; i++) {
      const focused = await cta.evaluate((el) => el === document.activeElement)
      if (focused) break
      await page.keyboard.press('Tab')
    }
    const outline = await cta.evaluate((el) => {
      const cs = getComputedStyle(el)
      return { style: cs.outlineStyle, width: Number.parseFloat(cs.outlineWidth) }
    })
    expect(outline.style).not.toBe('none')
    expect(outline.width).toBeGreaterThanOrEqual(2)
  })
})
