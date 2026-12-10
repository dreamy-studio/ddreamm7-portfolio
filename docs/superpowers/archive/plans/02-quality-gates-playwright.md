# Quality Gates (Playwright) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a Playwright end-to-end suite that pins the behaviour plan 01 introduced — deep links, in-place 404, no scroll hijacking, desktop-only snap, mobile navigation, locale switching, reduced-motion safety, back-button scroll restore — and run it in CI.

**Architecture:** A two-project Playwright config (`desktop` Chromium 1280×800, `mobile` iPhone 13 WebKit) drives the **built** site via `vite preview` on port 4173. A shared fixture pins theme/accent/locale in `localStorage` before the app boots, removing every source of environment-dependent flake. Six spec files map one-to-one onto the invariants above.

**Tech Stack:** Playwright (`@playwright/test`), pnpm 12.28.0, Node 26, Vite 8 (`vite preview`), GitHub Actions.

**Spec:** `docs/superpowers/archive/specs/quality-gates-playwright.md` — read it first; decisions D1–D8 are referenced by number below.

**Prerequisite:** plan `01-native-scroll-nav-and-routing` is complete and committed. This suite tests its behaviour; do not start it on the old slide-stage site.

## Pre-flight drift pass (2026-12-09)

This plan was written before plan 01 shipped, against its predicted file names. The shipped code was
checked against every assumption below; **fix these before Task 1**, because several of them make a
test fail for a reason that is not the test's fault.

1. **Four views have no `<h1>`.** `SkillsView`, `ProjectsView`, `ExperienceView` and `ContactView`
   render a page title as something other than a level-1 heading. Task 2 asserts one `<h1>` per route
   and the suite is right to: a page without an `<h1>` is a real accessibility defect. **Add the
   `<h1>`s to the views** (one heading each, styled like `NotFoundView`'s) rather than weakening the
   assertion to `level: 2`. `/` is fine (`HeroSection.vue:24`), `ProjectDetailView.vue:68` is fine.
2. **`getByRole('navigation')` is ambiguous.** The header nav, the footer nav and the mobile panel's
   nav are all `<nav>` elements, so Task 4's `page.getByRole('navigation').getByRole('link', …)` is a
   strict-mode violation waiting to happen. Scope it: `page.locator('header').getByRole('link', …)`.
3. **The nav has five entries, not four.** `NAV_SECTIONS` (`src/router/nav.ts`) is About → `/#about`,
   Skills, Projects, Experience, Contact. Task 4's footer loop over four labels still works; do not
   "fix" it to include About, which is a hash target on the deck rather than a route.
4. **The mobile toggle lives inside `MobileNav.vue`** (button at line 33), and `AppHeader` renders
   that component with `md:hidden`. So `data-testid="menu-toggle"` goes on that button, and the
   desktop assertion `toBeHidden()` holds because an ancestor is `display: none`.
5. **The panel is `v-show`, not `v-if`.** `#mobile-nav` exists in the DOM while closed. Role
   selectors still ignore it (it is out of the accessibility tree), but any `locator('#mobile-nav')`
   assertion must use `toBeHidden()`/`toBeVisible()`, never `toHaveCount(0)`.
6. **Panel settings are confirmed present**: `LocaleSwitcher`, `ThemeToggle` and `AccentPicker` are
   rendered inside `#mobile-nav`, so Task 4's panel assertions can stand.
7. **Project slugs** are `alpha`, `neon-runner`, `voxel-shooter`, `pixel-art-tool`, `terra-gen` — five
   cards, matching Task 2's `toHaveCount(5)`.
8. **The `/` heading is `hero.greeting`** → `Hi, I'm ddreamm7 ✨`. `/dream/i` matches, but `/hi, i'm/i`
   is the honest assertion; the name is content and may change.
9. **Node and pnpm moved.** Plan 00 pinned `pnpm@12.28.0` and Node 26 and dropped `@tsconfig/node24`
   for `@tsconfig/node26`. Task 8's workflow already reads `packageManager`, so only the `node-version`
   matters: it is correct at 24 only if you change it to 26.


## Global Constraints

- pnpm only. Every task's gate is `pnpm lint:check && pnpm build && pnpm test:e2e`.
- Test the **built** site: `pnpm preview --port 4173`. Never `pnpm dev` (D3).
- Two projects locally (`desktop`, `mobile`); the third (`mobile-webkit`) exists only under `CI` and only runs `scroll.spec.ts`. Nothing else (D2).
- `localStorage` must be pinned before first paint — `page.addInitScript`, never `page.evaluate` after `goto` (D4).
- `mouse.wheel` assertions run in the `desktop` project only (D6b).
- No screenshot/visual assertions in this plan (non-goal).
- Never assert on HTTP status for a client route — the SPA fallback returns 200 for everything.
- `data-testid` is allowed on exactly two elements: the project card root and the mobile menu trigger (D5). Everything else uses roles and accessible names.

## Verification strategy

Playwright **is** the verification here, so each task's proof is a green run of its own spec:

1. `pnpm lint:check && pnpm build` → exit 0.
2. `pnpm exec playwright test <spec>` → all tests pass in **both** projects.
3. For tasks 3, 4 and 7, also prove the assertion has teeth: temporarily break the behaviour, watch the test fail, revert. A test that cannot fail is documentation.

Run `pnpm exec playwright test --headed` when a failure's screenshot is not enough.

## Review Focus

1. **Hijack regression** — any `wheel`/`touchmove` listener calling `preventDefault` must fail `scroll.spec.ts`, including the projects grid (Task 3).
2. **Locale-dependent selectors** — a test passing only because the runner's browser is English is broken; the fixture pins `en` on every test (Task 1).
3. **Reveals leaving a blank page under reduced motion** — assert every `[data-reveal]` is at opacity 1, not merely that no error was logged (Task 6).
4. **Snap asserted at only one breakpoint** — `y proximity` on desktop **and** `none` on mobile; one alone lets the mobile trap return (Task 3).
5. **Scroll-restore faked by a top-reset** — "back lands on /projects" passes even if it throws away the offset; assert `scrollY` (Task 7).

---

## File Map

| Path | Responsibility |
|---|---|
| `playwright.config.ts` | projects, webServer, reporters, retries |
| `e2e/fixtures.ts` | pinned global state + re-exported `test`/`expect` |
| `e2e/routes.spec.ts` | every route loads directly; unknown slug renders 404 in place |
| `e2e/scroll.spec.ts` | no `preventDefault`, wheel scrolls, snap per breakpoint |
| `e2e/navigation.spec.ts` | mobile panel, footer nav, `aria-current`, focus on `<main>` |
| `e2e/i18n.spec.ts` | locale switch keeps route, translated detail copy |
| `e2e/motion.spec.ts` | reduced-motion contract on `[data-reveal]` |
| `e2e/history.spec.ts` | back from detail restores list scroll |
| `.github/workflows/ci.yml` | lint + build + e2e on push/PR |
| `src/components/projects/ProjectCard.vue` | add `data-testid="project-card"` (Task 2) |
| `src/components/layout/MobileNav.vue` | add `data-testid="menu-toggle"` (Task 4) |

## Interfaces

```ts
// e2e/fixtures.ts
export const test: typeof base.extend<...>   // page fixture pins localStorage
export { expect }

// playwright.config.ts
// projects: desktop, mobile, and mobile-webkit (CI only, scroll.spec.ts)
// use.baseURL === 'http://localhost:4173'
```

Scripts added to `package.json`:

```json
"test:e2e": "pnpm build && playwright test",
"test:e2e:ui": "playwright test --ui",
"test:e2e:report": "playwright show-report"
```

---

### Task 1: Bootstrap — config, fixture, smoke test

**Files:**
- Create: `playwright.config.ts`, `e2e/fixtures.ts`, `e2e/routes.spec.ts` (smoke only for now)
- Modify: `package.json`, `.gitignore`

**Interfaces:**
- Consumes: a built site (`dist/`).
- Produces: `test` and `expect` from `e2e/fixtures.ts`, used by every later spec.

- [ ] **Step 1: Install**

```bash
pnpm add -D @playwright/test
pnpm exec playwright install chromium webkit
```

Never install Playwright globally: `pnpm exec` always resolves the project's version, and a global CLI is just a second version to keep in sync. The browsers are per-user (`~/.cache/ms-playwright`), not per-project.

**This machine is Omarchy (Arch), so `--with-deps` does not apply.** That flag shells out to `apt-get` and exists for Debian/Ubuntu CI only. Locally, run the command above bare. If a browser fails to launch with missing shared libraries, install the system packages with pacman rather than reaching for `--with-deps`:

```bash
sudo pacman -S --needed nss atk at-spi2-atk cups libdrm libxkbcommon \
  libxcomposite libxdamage libxrandr libgbm pango cairo alsa-lib
```

Most of these are already present on this machine, so the bare install is expected to work first time.

- [ ] **Step 2: Add scripts to `package.json`**

The three scripts given in **Interfaces**. `test:e2e` builds first so a stale `dist/` can never make the suite lie.

- [ ] **Step 3: Create `playwright.config.ts`**

```ts
import { defineConfig, devices } from '@playwright/test'

const PORT = 4173

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI
    ? [['github'], ['html', { open: 'never' }]]
    : [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    colorScheme: 'dark',
    locale: 'en-US',
    reducedMotion: 'reduce',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: `pnpm preview --port ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } } },
    { name: 'mobile', use: { ...devices['iPhone 13'], browserName: 'chromium' } },
    // WebKit's bundled libs are Ubuntu-24.04-linked (libicu74, libjxl0.8);
    // Arch ships icu 78 / jxl 0.13, so it cannot launch on this machine.
    // CI's ubuntu image has the right set, so the engine that matters for
    // iPhones is covered where it can actually run (D2).
    ...(CI
      ? [{ name: 'mobile-webkit', testMatch: /scroll\.spec\.ts$/, use: { ...devices['iPhone 13'] } }]
      : []),
  ],
})
```

`browserName: 'chromium'` is not optional: `devices['iPhone 13']` sets `defaultBrowserType: 'webkit'`, so omitting it re-breaks the local gate. The descriptor still provides the 390×664 viewport, DPR 3, `hasTouch` and the iOS UA.

`const CI = !!process.env.CI` is declared once at the top of the file and reused by `retries`, `reporter` and `forbidOnly`.

`reducedMotion: 'reduce'` at config level is deliberate (D4): every spec gets deterministic, animation-free assertions, and `motion.spec.ts` restates it for self-documentation.

- [ ] **Step 4: Create `e2e/fixtures.ts`**

```ts
import { test as base, expect } from '@playwright/test'

export const test = base.extend({
  page: async ({ page }, use) => {
    await page.addInitScript(() => {
      localStorage.setItem('dreamdev:flavor', 'mocha')
      localStorage.setItem('dreamdev:accent', 'mauve')
      localStorage.setItem('dreamdev:locale', 'en')
    })
    await use(page)
  },
})

export { expect }
```

- [ ] **Step 5: Write the smoke spec `e2e/routes.spec.ts`**

```ts
import { test, expect } from './fixtures'

test('home deck renders', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(page.locator('html')).toHaveClass(/mocha/)
})
```

- [ ] **Step 6: Ignore generated artifacts**

Append to `.gitignore`: `test-results/`, `playwright-report/`, `blob-report/`, `playwright/.cache/`.

- [ ] **Step 7: Verify**

Run: `pnpm lint:check && pnpm build && pnpm exec playwright test routes.spec.ts`
Expected: 2 passed locally (one per project; CI additionally runs `mobile-webkit`). Then run it with the flavor line temporarily changed to `'latte'` in the fixture and confirm the test **fails** — that proves the fixture is actually pinning state. Revert.

- [ ] **Step 8: Commit**

```bash
git add playwright.config.ts e2e package.json pnpm-lock.yaml .gitignore
git commit -m "test(e2e): add playwright harness with pinned global state"
```

---

### Task 2: Routes and the in-place 404

**Files:**
- Modify: `e2e/routes.spec.ts`, `src/components/projects/ProjectCard.vue`

**Interfaces:**
- Consumes: `test`, `expect` from `./fixtures`.
- Produces: the route table as data inside the spec, reused by navigation specs.

- [ ] **Step 1: Add `data-testid="project-card"`**

On the `<article>` root of `ProjectCard.vue` (D5). Nothing else changes.

- [ ] **Step 2: Extend `e2e/routes.spec.ts`**

```ts
import { test, expect } from './fixtures'

const routes = [
  { path: '/', heading: /hi, i'm/i },
  { path: '/skills', heading: /skills/i },
  { path: '/projects', heading: /projects/i },
  { path: '/projects/alpha', heading: /project alpha/i },
  { path: '/experience', heading: /experience/i },
  { path: '/contact', heading: /contact/i },
]

for (const route of routes) {
  test(`${route.path} loads directly`, async ({ page }) => {
    await page.goto(route.path)
    await expect(page.getByRole('heading', { level: 1, name: route.heading })).toBeVisible()
    await expect(page.locator('main')).toBeVisible()
  })
}

test('unknown slug renders 404 without redirecting', async ({ page }) => {
  await page.goto('/projects/nope')
  await expect(page.getByRole('heading', { name: /404/ })).toBeVisible()
  expect(new URL(page.url()).pathname).toBe('/projects/nope')
})

test('unknown path renders 404', async ({ page }) => {
  await page.goto('/this/does/not/exist')
  await expect(page.getByRole('heading', { name: /404/ })).toBeVisible()
})

test('projects grid lists every project', async ({ page }) => {
  await page.goto('/projects')
  await expect(page.getByTestId('project-card')).toHaveCount(5)
})
```

Every entry uses a level-1 heading because each view has exactly one `<h1>`; if a view ships without one, that is a real defect and the test should say so.

- [ ] **Step 3: Verify**

Run: `pnpm lint:check && pnpm build && pnpm test:e2e -- routes.spec.ts`
Expected: 18 passed (9 tests × 2 local projects).

If `/projects/alpha` fails the heading assertion, check whether plan 01's detail view renders `t('projects.items.alpha.title')` as an `<h1>` — do not weaken the test to `level: 2`.

- [ ] **Step 4: Commit**

```bash
git add e2e/routes.spec.ts src/components/projects/ProjectCard.vue
git commit -m "test(e2e): cover direct route loads and the in-place 404"
```

---

### Task 3: Scroll integrity — no hijack, snap by breakpoint

**Files:**
- Create: `e2e/scroll.spec.ts`

**Interfaces:**
- Consumes: `test`, `expect` from `./fixtures`.

- [ ] **Step 1: Write `e2e/scroll.spec.ts`**

```ts
import { test, expect } from './fixtures'

test('no listener prevents wheel defaults', async ({ page }) => {
  await page.goto('/projects')
  const prevented = await page.evaluate(() => {
    let hit = false
    const spy = (e: WheelEvent) => { hit = e.defaultPrevented }
    window.addEventListener('wheel', spy, true)
    // Dispatch from a real element, not from `window`. A wheel event fired
    // directly on `window` has a propagation path of just `window`, so a
    // hijack registered on `document` or `body` — which is how they are
    // actually written — would never run and this test would pass anyway.
    document.body.dispatchEvent(
      new WheelEvent('wheel', { deltaY: 300, cancelable: true, bubbles: true }),
    )
    window.removeEventListener('wheel', spy, true)
    return hit
  })
  expect(prevented).toBe(false)
})

test('wheel scrolls the document', async ({ page }) => {
  test.skip((page) => (page.viewportSize()?.width ?? 0) < 768, 'mouse.wheel is unreliable in WebKit (D6b)')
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
  const desktopWidth = (page.viewportSize()?.width ?? 0) >= 768
  expect(snap).toBe(desktopWidth ? 'y proximity' : 'none')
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
```

- [ ] **Step 2: Prove the hijack test has teeth**

Temporarily add to `HomeView.vue`'s `onMounted`: `document.addEventListener('wheel', (e) => e.preventDefault(), { passive: false })`.
Run `pnpm test:e2e -- scroll.spec.ts`. Expected: **`no listener prevents wheel defaults` fails in both projects**; remove the listener and confirm green.

This step is also a check on the probe itself: it registers on `document`, so if the test still passes, the event is not reaching the listener — fix the dispatch target, do not weaken the assertion.

- [ ] **Step 3: Prove the mobile snap test has teeth**

Temporarily remove the `@media (min-width: 768px)` guard around `html.is-deck` in `src/style.css`.
Run the spec. Expected: **`snap is desktop-only` fails in the mobile project**; restore the guard.

- [ ] **Step 4: Verify**

Run: `pnpm lint:check && pnpm build && pnpm test:e2e -- scroll.spec.ts`
Expected: green in both projects, with the two `desktop`-only skips reported as skipped, not failed.

- [ ] **Step 5: Commit**

```bash
git add e2e/scroll.spec.ts
git commit -m "test(e2e): assert native scrolling and breakpoint-scoped snap"
```

---

### Task 4: Navigation — mobile panel, footer nav, active state, focus

**Files:**
- Modify: `src/components/layout/MobileNav.vue`, `e2e/navigation.spec.ts` (create)

**Interfaces:**
- Consumes: `test`, `expect`.
- Produces: `data-testid="menu-toggle"` on the disclosure button.

- [ ] **Step 1: Add `data-testid="menu-toggle"`**

On the `<button>` that opens `MobileNav.vue` (D5).

- [ ] **Step 2: Write `e2e/navigation.spec.ts`**

```ts
import { test, expect } from './fixtures'

test.describe('mobile menu', () => {
  test.skip(({ }, testInfo) => testInfo.project.name !== 'mobile', 'menu is mobile-only')

  test('opens, navigates and closes', async ({ page }) => {
    await page.goto('/')
    const toggle = page.getByTestId('menu-toggle')
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')
    await page.getByRole('link', { name: 'Skills', exact: true }).click()
    await expect(page).toHaveURL(/\/skills$/)
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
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
    await expect(panel.getByRole('button', { name: /switch to english/i })).toBeVisible()
    await expect(panel.getByRole('button', { name: /accent/i })).toBeVisible()
  })
})

test.describe('desktop navigation', () => {
  test.skip(({ }, testInfo) => testInfo.project.name !== 'desktop', 'header nav is md+')

  test('does not render the mobile trigger', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByTestId('menu-toggle')).toBeHidden()
  })

  test('footer nav reaches every page', async ({ page }) => {
    await page.goto('/')
    const footerNav = page.locator('footer nav')
    for (const [label, path] of [
      ['Skills', '/skills'],
      ['Projects', '/projects'],
      ['Experience', '/experience'],
      ['Contact', '/contact'],
    ] as const) {
      await footerNav.getByRole('link', { name: label, exact: true }).click()
      await expect(page).toHaveURL(new RegExp(`${path}$`))
    }
  })

  test('projects stays current on a detail page', async ({ page }) => {
    await page.goto('/projects/alpha')
    await expect(page.getByRole('navigation').getByRole('link', { name: 'Projects', exact: true }))
      .toHaveAttribute('aria-current', 'page')
  })
})

test('focus moves to main after client-side navigation', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Skills', exact: true }).first().click()
  await expect(page).toHaveURL(/\/skills$/)
  await expect.poll(() => page.evaluate(() => document.activeElement?.id)).toBe('main')
})
```

The focus test must come after navigation settles; if it flakes, wait on the URL first (as written) rather than adding a timeout.

- [ ] **Step 3: Verify**

Run: `pnpm lint:check && pnpm build && pnpm test:e2e -- navigation.spec.ts`
Expected: 7 passed, with the mobile-only and desktop-only blocks skipping in the opposite project (reported as skips).

- [ ] **Step 4: Commit**

```bash
git add e2e/navigation.spec.ts src/components/layout/MobileNav.vue
git commit -m "test(e2e): cover mobile menu, footer nav, active state and focus"
```

---

### Task 5: Locale switching

**Files:**
- Create: `e2e/i18n.spec.ts`

- [ ] **Step 1: Write `e2e/i18n.spec.ts`**

```ts
import { test, expect } from './fixtures'

test('switching locale keeps the route and translates the detail', async ({ page }) => {
  await page.goto('/projects/alpha')
  const heading = page.getByRole('heading', { level: 1 })
  await expect(heading).toHaveText(/project alpha/i)

  await page.getByRole('button', { name: /switch to spanish/i }).first().click()

  await expect(page).toHaveURL(/\/projects\/alpha$/)
  await expect(heading).not.toHaveText(/project alpha/i)
  await expect(page.locator('html')).toHaveAttribute('lang', 'es')
})

test('locale choice persists across routes', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: /switch to spanish/i }).first().click()
  await page.getByRole('link', { name: /proyectos/i }).first().click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'es')
})
```

`/switch to spanish/i` must be reached with `.first()` because the control exists in the header (desktop) and the panel (mobile); only one is visible per project. If a stricter selector is needed, scope by `page.locator('header')` or `#mobile-nav` using the project name.

- [ ] **Step 2: Verify**

Run: `pnpm lint:check && pnpm build && pnpm test:e2e -- i18n.spec.ts`
Expected: 4 passed. If the Spanish nav label differs from `Proyectos` in `es.json`, use the value found there — do not change `es.json` to satisfy a test.

- [ ] **Step 3: Commit**

```bash
git add e2e/i18n.spec.ts
git commit -m "test(e2e): assert locale switching preserves the route"
```

---

### Task 6: Reduced-motion contract

**Files:**
- Create: `e2e/motion.spec.ts`

- [ ] **Step 1: Write `e2e/motion.spec.ts`**

```ts
import { test, expect } from './fixtures'

test.use({ reducedMotion: 'reduce' })

for (const path of ['/', '/skills', '/projects', '/projects/alpha', '/experience', '/contact']) {
  test(`no reveal is left hidden at ${path}`, async ({ page }) => {
    await page.goto(path)
    const hidden = await page.locator('[data-reveal]').evaluateAll((els) =>
      els.filter((el) => Number(getComputedStyle(el).opacity) < 1).length,
    )
    expect(hidden).toBe(0)
  })
}
```

This is the assertion that matters: under reduced motion every reveal must already be at its final state. A blank section is the failure this catches.

- [ ] **Step 2: Prove it has teeth**

Temporarily change `useScrollReveal` to skip its reduced-motion branch (so it always calls `gsap.set(targets, { opacity: 0 })`).
Run the spec. Expected: several failures. Restore.

- [ ] **Step 3: Verify**

Run: `pnpm lint:check && pnpm build && pnpm test:e2e -- motion.spec.ts`
Expected: 12 passed.

- [ ] **Step 4: Commit**

```bash
git add e2e/motion.spec.ts
git commit -m "test(e2e): pin the reduced-motion reveal contract"
```

---

### Task 7: History — back button restores scroll

**Files:**
- Create: `e2e/history.spec.ts`

- [ ] **Step 1: Write `e2e/history.spec.ts`**

```ts
import { test, expect } from './fixtures'

test('back from a project detail restores the list offset', async ({ page }) => {
  await page.goto('/projects')
  await page.evaluate(() => window.scrollTo(0, 600))
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(400)

  await page.getByTestId('project-card').first().getByRole('link').first().click()
  await expect(page).toHaveURL(/\/projects\/[a-z-]+$/)

  await page.goBack()
  await expect(page).toHaveURL(/\/projects$/)
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(400)
})

test('forward to a new route starts at the top', async ({ page }) => {
  await page.goto('/projects')
  await page.evaluate(() => window.scrollTo(0, 600))
  await page.getByRole('link', { name: 'Skills', exact: true }).first().click()
  await expect(page).toHaveURL(/\/skills$/)
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeLessThan(50)
})
```

- [ ] **Step 2: Verify**

Run: `pnpm lint:check && pnpm build && pnpm test:e2e -- history.spec.ts`
Expected: 4 passed. If the first test fails with `scrollY === 0`, the `scrollBehavior` is returning `{ top: 0 }` before `savedPosition` — plan 01 Task 9 requires `savedPosition` first.

- [ ] **Step 3: Commit**

```bash
git add e2e/history.spec.ts
git commit -m "test(e2e): verify back-button scroll restoration"
```

---

### Task 8: CI and test documentation

**Files:**
- Create: `.github/workflows/ci.yml`
- Modify: `AGENTS.md`

- [ ] **Step 1: Create `.github/workflows/ci.yml`**

```yaml
name: CI
on:
  push:
    branches: [main]
  pull_request:

jobs:
  verify:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 26
          cache: pnpm
      - run: pnpm install --frozen-lockfile
      - run: pnpm lint:check
      - run: pnpm build
      - run: pnpm exec playwright install --with-deps chromium webkit
      - run: pnpm exec playwright test
      - uses: actions/upload-artifact@v4
        if: failure()
        with:
          name: playwright-report
          path: playwright-report/
          retention-days: 7
```

`pnpm/action-setup` reads the pinned `packageManager` field, so no version needs repeating. `pnpm build` runs before the install of browsers so a type error fails fast and cheaply.

CI is where the third project appears: `mobile-webkit` runs `scroll.spec.ts` on the real engine, because `ubuntu-latest` has the `libicu74`/`libjxl0.8` set that Arch does not. That is why this step installs both `chromium` **and** `webkit` while local runs only ever launch Chromium.

- [ ] **Step 2: Document the suite in `AGENTS.md`**

Add two bullets under the commands section: `pnpm test:e2e` (builds, then runs Playwright against `vite preview` on 4173) and the fixture rule — global state is pinned in `e2e/fixtures.ts`; new specs import `test`/`expect` from there, never from `@playwright/test` directly.

- [ ] **Step 3: Verify**

Run the full gate locally: `pnpm lint:check && pnpm build && pnpm test:e2e`
Expected: every spec green in both local projects; total runtime under ~2 minutes.

Then push a branch and confirm the workflow is green. CI runs three projects (`scroll.spec.ts` additionally on `mobile-webkit`), so the CI test count is higher than the local one — that is expected, not a failure.

- [ ] **Step 4: Commit**

```bash
git add .github/workflows/ci.yml AGENTS.md
git commit -m "ci: run lint, build and playwright on every push"
```

---

## Out of scope

Screenshot baselines, `@axe-core/playwright`, coverage, Firefox, and performance budgets. The first
two are worth revisiting once the site has real content (plan 04) and prerendering (plan 03), because
both change what a "correct" render looks like.
