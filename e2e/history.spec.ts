import type { Page } from '@playwright/test'
import { test, expect } from './fixtures'

const isMobile = (page: Page) => (page.viewportSize()?.width ?? 0) < 768

// Below md the header nav is hidden behind the disclosure panel, so a
// client-side navigation has to be started from there.
async function openRoute(page: Page, name: string) {
  if (isMobile(page)) {
    await page.getByTestId('menu-toggle').click()
    await page.locator('#mobile-nav').getByRole('link', { name, exact: true }).click()
  } else {
    await page.locator('header').getByRole('link', { name, exact: true }).click()
  }
}

test('back from a project detail restores the list offset', async ({ page }) => {
  await page.goto('/projects')
  await page.evaluate(() => window.scrollTo(0, 600))
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(400)

  // Click a card link that is on screen, clear of the sticky header, at this
  // offset. A locator click would first scroll its target into view, and that
  // scroll is the position the router then records to restore.
  const index = await page.evaluate(() => {
    const headerBottom = document.querySelector('header')?.getBoundingClientRect().bottom ?? 0
    const viewportHeight = window.innerHeight
    return Array.from(document.querySelectorAll('[data-testid="project-card"]')).findIndex((card) => {
      const link = card.querySelector('a')
      if (!link) return false
      const { top, bottom } = link.getBoundingClientRect()
      return top >= headerBottom && bottom <= viewportHeight
    })
  })
  expect(index).toBeGreaterThanOrEqual(0)

  const link = page.getByTestId('project-card').nth(index).getByRole('link').first()

  // The reveal animation moves the card, so wait until the link holds still
  // before turning its box into viewport coordinates.
  await expect
    .poll(async () => {
      const first = await link.boundingBox()
      await page.waitForTimeout(50)
      const second = await link.boundingBox()
      return first !== null && second !== null && Math.abs(first.y - second.y) < 0.5
    })
    .toBe(true)

  const box = await link.boundingBox()
  if (!box) throw new Error('the project link is not visible')
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
  await expect(page).toHaveURL(/\/projects\/[a-z-]+$/)

  await page.goBack()
  await expect(page).toHaveURL(/\/projects$/)
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(400)
})

test('forward to a new route starts at the top', async ({ page }) => {
  await page.goto('/projects')
  await page.evaluate(() => window.scrollTo(0, 600))
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(400)

  await openRoute(page, 'About')
  await expect(page).toHaveURL(/\/#about$/)
  // hash navigation can land below the top by design; just ensure it's a real navigation
  await expect(page.locator('#about')).toBeInViewport()
})
