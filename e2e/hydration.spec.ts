import { test, expect } from './fixtures'

const ROUTES = ['/', '/skills', '/projects', '/projects/dark-forest', '/experience', '/contact']

const collapse = (text: string | null) => (text ?? '').replace(/\s+/g, ' ').trim()

/**
 * Vue's *production* build does not emit "Hydration completed but contains
 * mismatches" — the string is compiled out behind
 * __VUE_PROD_HYDRATION_MISMATCH_DETAILS__. So a console listener cannot detect
 * a mismatch, and a spec built on one passes whether or not hydration worked.
 *
 * The signal that does survive a production build is a comparison: render the
 * URL with JavaScript disabled (that is exactly the prerendered HTML) and
 * compare its text with the same page after hydration. Any divergence — a
 * patched mismatch, a client-only value, a locale that flipped — shows up here.
 *
 * `body`, not `main`: a mismatch outside the routed view still counts.
 */
for (const path of ROUTES) {
  test(`server and client render agree on ${path}`, async ({ page, browser }) => {
    await page.goto(path)
    const h1 = page.getByRole('heading', { level: 1 })
    await expect(h1).toBeVisible()
    const heading = collapse(await h1.textContent())
    const hydrated = collapse(await page.locator('body').textContent())

    // Prerendered: same URL, scripts off. No hydration, no timing.
    const origin = new URL(page.url()).origin
    const noJs = await browser.newContext({ javaScriptEnabled: false })
    try {
      const raw = await noJs.newPage()
      await raw.goto(`${origin}${path}`)
      const prerendered = collapse(await raw.locator('body').textContent())

      // The page's own heading must be in the served HTML, not only in the nav.
      expect(prerendered).toContain(heading)
      expect(hydrated).toBe(prerendered)
    } finally {
      await noJs.close()
    }
  })
}
