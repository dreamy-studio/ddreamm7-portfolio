import type { Page } from '@playwright/test'
import { test, expect } from './fixtures'

const isMobile = (page: Page) => (page.viewportSize()?.width ?? 0) < 768

test.describe('mobile menu', () => {
  test.skip(({ page }) => !isMobile(page), 'menu is mobile-only')

  test('opens, navigates and closes', async ({ page }) => {
    await page.goto('/')
    const toggle = page.getByTestId('menu-toggle')
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')
    await page.locator('header').getByRole('link', { name: 'Projects', exact: true }).click()
    await expect(page).toHaveURL(/\/projects$/)
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
  })

  test('anchor link scrolls home and closes', async ({ page }) => {
    await page.goto('/')
    const toggle = page.getByTestId('menu-toggle')
    await toggle.click()
    await page.locator('header').getByRole('link', { name: 'Skills', exact: true }).click()
    await expect(page).toHaveURL(/\/#skills$/)
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await expect(page.locator('#skills')).toBeInViewport()
  })

  test('closes on Escape', async ({ page }) => {
    await page.goto('/')
    const toggle = page.getByTestId('menu-toggle')
    await toggle.click()
    await page.keyboard.press('Escape')
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
  })

  test('settings controls live inside the panel', async ({ page }) => {
    await page.goto('/')
    await page.getByTestId('menu-toggle').click()
    const panel = page.locator('#mobile-nav')
    await expect(panel.getByRole('button', { name: /switch to spanish/i })).toBeVisible()
    await expect(panel.getByRole('button', { name: /accent/i })).toBeVisible()
  })
})

test.describe('desktop navigation', () => {
  test.skip(({ page }) => isMobile(page), 'header nav is md+')

  test('does not render the mobile trigger', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByTestId('menu-toggle')).toBeHidden()
  })

  test('footer nav reaches every destination', async ({ page }) => {
    await page.goto('/')
    const footerNav = page.locator('footer nav')
    for (const [label, path] of [
      ['Skills', '/#skills'],
      ['Projects', '/projects'],
      ['Experience', '/#experience'],
      ['Contact', '/#contact'],
    ] as const) {
      await footerNav.getByRole('link', { name: label, exact: true }).click()
      await expect(page).toHaveURL(new RegExp(`${path.replace('#', '#')}$`))
      if (path.startsWith('/#')) {
        await expect(page.locator(path.slice(1))).toBeInViewport()
      }
    }
  })

  test('projects stays current on a detail page', async ({ page }) => {
    await page.goto('/projects/dark-forest')
    await expect(page.locator('header').getByRole('link', { name: 'Projects', exact: true }))
      .toHaveAttribute('aria-current', 'page')
  })
})

test('focus moves to main after client-side navigation', async ({ page }) => {
  await page.goto('/')
  if (isMobile(page)) {
    await page.getByTestId('menu-toggle').click()
    await page.locator('#mobile-nav').getByRole('link', { name: 'Projects', exact: true }).click()
  } else {
    await page.locator('header').getByRole('link', { name: 'Projects', exact: true }).click()
  }
  await expect(page).toHaveURL(/\/projects$/)
  await expect.poll(() => page.evaluate(() => document.activeElement?.id)).toBe('main')
})
