import { test, expect } from './fixtures'

const ROUTES = ['/', '/skills', '/projects', '/projects/alpha', '/experience', '/contact']

for (const path of ROUTES) {
  test(`hydrates without mismatch on ${path}`, async ({ page }) => {
    const noise: string[] = []
    page.on('console', (msg) => {
      if (msg.type() === 'error' || msg.type() === 'warning') noise.push(msg.text())
    })
    page.on('pageerror', (err) => noise.push(err.message))

    await page.goto(path)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    expect(noise.filter((m) => /hydration|mismatch/i.test(m))).toEqual([])
  })
}
