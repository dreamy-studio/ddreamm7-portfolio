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

  test('icon controls meet 44px target and theme toggle updates surface token', async ({ page }) => {
    await page.goto('/')

    const menuToggle = page.getByTestId('menu-toggle')
    if (await menuToggle.isVisible()) {
      await menuToggle.click()
      const nav = page.locator('#mobile-nav')
      await expect(nav).toBeVisible()
      const navButtons = nav.locator('button')
      const navCount = await navButtons.count()
      expect(navCount).toBeGreaterThan(0)
      for (let i = 0; i < navCount; i++) {
        const box = await navButtons.nth(i).boundingBox()
        expect(box?.width ?? 0, `mobile-nav button ${i} width`).toBeGreaterThanOrEqual(44)
        expect(box?.height ?? 0, `mobile-nav button ${i} height`).toBeGreaterThanOrEqual(44)
      }
    }

    const headerButtons = page.locator('header button:visible')
    const count = await headerButtons.count()
    expect(count).toBeGreaterThan(0)
    for (let i = 0; i < count; i++) {
      const box = await headerButtons.nth(i).boundingBox()
      expect(box?.width ?? 0, `header button ${i} width`).toBeGreaterThanOrEqual(44)
      expect(box?.height ?? 0, `header button ${i} height`).toBeGreaterThanOrEqual(44)
    }

    const before = await page.evaluate(() =>
      getComputedStyle(document.documentElement).getPropertyValue('--md-sys-color-surface').trim(),
    )
    const themeButton = page
      .locator('header button:visible')
      .filter({ has: page.locator('svg path[d*="12.79"], svg circle[cx="12"][cy="12"]') })
      .first()
    await themeButton.click()
    await expect(page.locator('html')).toHaveClass(/latte/)
    const after = await page.evaluate(() =>
      getComputedStyle(document.documentElement).getPropertyValue('--md-sys-color-surface').trim(),
    )
    expect(after).not.toBe(before)
  })

  test('chips use material sizing and keep external-link attributes', async ({ page }) => {
    await page.goto('/')
    const chip = page.locator('#skills a:has-text("Vue")').first()
    await expect(chip).toBeVisible()

    const styles = await chip.evaluate((el) => {
      const cs = getComputedStyle(el)
      const root = getComputedStyle(document.documentElement)
      return {
        height: cs.height,
        color: cs.color,
        expected: root.getPropertyValue('--md-sys-color-on-surface-variant').trim(),
        target: el.getAttribute('target'),
        rel: el.getAttribute('rel'),
      }
    })

    expect(styles.height).toBe('32px')
    expect(styles.target).toBe('_blank')
    expect(styles.rel).toContain('noopener')

    const expected = await page.evaluate((value) => {
      const probe = document.createElement('div')
      probe.style.color = value
      document.body.appendChild(probe)
      const color = getComputedStyle(probe).color
      probe.remove()
      return color
    }, styles.expected)
    expect(styles.color).toBe(expected)
  })

  test('mobile dialog traps escape and restores focus', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/')

    const trigger = page.getByTestId('menu-toggle')
    await expect(trigger).toBeVisible()
    await trigger.click()

    const dialog = page.getByRole('dialog', { name: /menu|menú/i })
    await expect(dialog).toBeVisible()

    const overflow = await page.evaluate(() => document.body.style.overflow)
    expect(overflow).toBe('hidden')

    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()

    const restored = await page.evaluate(() => ({
      overflow: document.body.style.overflow,
      activeTestId: (document.activeElement as HTMLElement | null)?.dataset.testid ?? null,
    }))
    expect(restored.overflow).toBe('')
    expect(restored.activeTestId).toBe('menu-toggle')
  })

  test('mobile dialog label follows the page language', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/es')
    await page.getByTestId('menu-toggle').click()
    await expect(page.getByRole('dialog', { name: 'Menú' })).toBeVisible()
  })

  test('no horizontal overflow at 320px and hero heading uses on-surface', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 })
    for (const path of ['/', '/projects', '/projects/dark-forest']) {
      await page.goto(path)
      const overflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }))
      expect(overflow.scrollWidth, path).toBeLessThanOrEqual(overflow.innerWidth + 1)
    }

    await page.goto('/')
    const h1 = page.locator('h1').first()
    const color = await h1.evaluate((el) => getComputedStyle(el).color)
    const expected = await page.evaluate(() => {
      const probe = document.createElement('div')
      probe.style.color = 'var(--md-sys-color-on-surface)'
      document.body.appendChild(probe)
      const c = getComputedStyle(probe).color
      probe.remove()
      return c
    })
    expect(color).toBe(expected)
  })
})
