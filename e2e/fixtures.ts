import { test as base, expect } from '@playwright/test'

export const test = base.extend({
  page: async ({ page }, use) => {
    await page.addInitScript(() => {
      localStorage.setItem('dreamdev:flavor', 'mocha')
      localStorage.setItem('dreamdev:accent', 'mauve')
      // Locale is deliberately not pinned: the URL path decides the language now.
    })
    await use(page)
  },
})

export { expect }
