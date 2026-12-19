import { test, expect, type Page } from './fixtures'

type Queued = [string, { route?: string; path?: string }]

const queuedPageviews = (page: Page) =>
  page.evaluate(() =>
    (((window as unknown as { vaq?: Queued[] }).vaq ?? []) as Queued[])
      .filter(([kind]) => kind === 'pageview')
      .map(([, data]) => data),
  )

const speedRoute = (page: Page) =>
  page.evaluate(
    () =>
      document
        .querySelector('script[src*="speed-insights"]')
        ?.getAttribute('data-route') ?? null,
  )

test('initial load queues a pageview for the current route', async ({ page }) => {
  await page.goto('/projects')
  await expect.poll(() => queuedPageviews(page)).toContainEqual({
    route: '/projects',
    path: '/projects',
  })
  await expect.poll(() => speedRoute(page)).toBe('/projects')
})

test('client-side navigation records the new route, not the first one', async ({ page }) => {
  await page.goto('/projects')
  await expect.poll(() => queuedPageviews(page)).not.toHaveLength(0)

  await page.locator('[data-testid="project-card"] h3 a').first().click()
  await expect(page).toHaveURL(/\/projects\/[^/]+$/)

  await expect.poll(() => queuedPageviews(page)).toContainEqual({
    route: '/projects/[slug]',
    path: expect.stringMatching(/^\/projects\/[^/]+$/),
  })
  await expect.poll(() => speedRoute(page)).toBe('/projects/[slug]')
})
