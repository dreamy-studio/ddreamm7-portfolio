import { test, expect } from './fixtures'

test.use({ reducedMotion: 'reduce' })

for (const path of ['/', '/skills', '/projects', '/projects/dark-forest', '/experience', '/contact']) {
  test(`no reveal is left hidden at ${path}`, async ({ page }) => {
    await page.goto(path)
    const hidden = await page.locator('[data-reveal]').evaluateAll((els) =>
      els.filter((el) => Number(getComputedStyle(el).opacity) < 1).length,
    )
    expect(hidden).toBe(0)
  })
}
