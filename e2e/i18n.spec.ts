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

async function clickNavLink(page: Page, name: RegExp) {
  if (isMobile(page) && !(await page.locator('#mobile-nav').isVisible())) {
    await page.getByTestId('menu-toggle').click()
  }
  await page.locator('header').getByRole('link', { name }).click()
}

test('switching locale moves to the /es URL and translates', async ({ page }) => {
  await page.goto('/projects/dark-forest')
  const heading = page.getByRole('heading', { level: 1 })
  await expect(heading).toHaveText(/dark forest/i)

  await switchToSpanish(page)

  await expect(page).toHaveURL(/\/es\/projects\/dark-forest$/)
  await expect(heading).toHaveText(/dark forest/i)
  await expect(page.getByRole('heading', { level: 2, name: /capturas/i })).toBeVisible()
  await expect(page.locator('figcaption').first()).toHaveText(/primera versión jugable/i)
  await expect(page.locator('html')).toHaveAttribute('lang', 'es')
})

test('language survives navigation across routes', async ({ page }) => {
  await page.goto('/es')
  await expect(page.locator('html')).toHaveAttribute('lang', 'es')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/hola/i)

  await clickNavLink(page, /^proyectos$/i)

  await expect(page).toHaveURL(/\/es\/projects$/)
  await expect(page.locator('html')).toHaveAttribute('lang', 'es')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/proyectos/i)
})

test('anchor navigation keeps the Spanish URL', async ({ page }) => {
  await page.goto('/es/projects')
  await clickNavLink(page, /^habilidades$/i)
  await expect(page).toHaveURL(/\/es#skills$/)
  await expect(page.locator('html')).toHaveAttribute('lang', 'es')
  await expect(page.locator('#skills')).toBeInViewport()
})
