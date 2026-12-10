import type { Page } from '@playwright/test'
import { test, expect } from './fixtures'

const isMobile = (page: Page) => (page.viewportSize()?.width ?? 0) < 768

// The header controls are display:none below md, so the mobile project has to
// go through the disclosure panel; on desktop the header itself is the target.
function localeSwitcher(page: Page) {
  return isMobile(page)
    ? page.locator('#mobile-nav').getByRole('button', { name: /switch to spanish/i })
    : page.locator('header').getByRole('button', { name: /switch to spanish/i })
}

async function switchToSpanish(page: Page) {
  if (isMobile(page)) await page.getByTestId('menu-toggle').click()
  await localeSwitcher(page).click()
}

test('switching locale keeps the route and translates the detail', async ({ page }) => {
  await page.goto('/projects/alpha')
  const heading = page.getByRole('heading', { level: 1 })
  await expect(heading).toHaveText(/project alpha/i)

  await switchToSpanish(page)

  await expect(page).toHaveURL(/\/projects\/alpha$/)
  await expect(heading).not.toHaveText(/project alpha/i)
  await expect(page.locator('html')).toHaveAttribute('lang', 'es')
})

test('locale choice persists across routes', async ({ page }) => {
  await page.goto('/')
  await switchToSpanish(page)
  await page.locator('header').getByRole('link', { name: /proyectos/i }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'es')
})
