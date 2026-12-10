import { test, expect } from './fixtures'

test('no listener prevents wheel defaults', async ({ page }) => {
  await page.goto('/projects')
  const prevented = await page.evaluate(() => {
    // Dispatch from a real element, not from `window`. A wheel event fired
    // directly on `window` has a propagation path of just `window`, so a
    // hijack registered on `document` or `body` — which is how they are
    // actually written — would never run and this test would pass anyway.
    const event = new WheelEvent('wheel', { deltaY: 300, cancelable: true, bubbles: true })
    document.body.dispatchEvent(event)
    // Read the flag after dispatch returns: a capture-phase spy on `window`
    // reads `defaultPrevented` before a bubble-phase listener on `document`
    // has run, which would miss the exact hijack this test is looking for.
    return event.defaultPrevented
  })
  expect(prevented).toBe(false)
})

test('wheel scrolls the document', async ({ page }) => {
  test.skip(
    (page.viewportSize()?.width ?? 0) < 768,
    'mouse.wheel is unreliable in WebKit (D6b)',
  )
  await page.goto('/projects')
  await page.mouse.move(400, 400)
  await page.mouse.wheel(0, 600)
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0)
})

test('snap is desktop-only', async ({ page }) => {
  await page.goto('/')
  const snap = await page.evaluate(
    () => getComputedStyle(document.documentElement).scrollSnapType,
  )
  // Chromium serialises `y proximity` as `y`: proximity is the initial
  // strictness and is omitted from the computed value. WebKit keeps both
  // tokens. Normalise so the assertion is about the axis and strictness we
  // asked for, not about how the engine spells the default.
  const snapped = snap === 'y proximity' ? 'y' : snap
  const desktopWidth = (page.viewportSize()?.width ?? 0) >= 768
  expect(snapped).toBe(desktopWidth ? 'y' : 'none')
})

test('non-deck pages never snap', async ({ page }) => {
  await page.goto('/projects')
  const snap = await page.evaluate(
    () => getComputedStyle(document.documentElement).scrollSnapType,
  )
  expect(snap).toBe('none')
})

test('deck offers a way forward from About', async ({ page }) => {
  await page.goto('/')
  const deckLinks = page.locator('[data-reveal]').getByRole('link', { name: /projects|contact/i })
  await expect(deckLinks.first()).toBeVisible()
})
