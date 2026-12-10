# Quality Gates (Playwright) — Design

**Status:** archived — landed in `main`
**Date:** 2026-12-08
**Repo:** `ddreamm7-portfolio`
**Plan:** `docs/superpowers/archive/plans/02-quality-gates-playwright.md`

## Intent

Plan 01 replaced the site's navigation model: no wheel hijacking, real routes, a desktop-only snap
deck, a mobile menu, translated detail pages, reduced-motion safety. None of that is protected by a
test. `pnpm build` proves the types line up; it proves nothing about whether scrolling still works.

This adds an end-to-end suite that turns the invariants of plan 01 into executable claims, plus the
CI job that runs it.

## Goals

1. Every route loads **directly** (deep link / hard refresh), not only via in-app navigation.
2. The 404 renders in place for an unknown project slug, keeping the URL.
3. No scroll handler calls `preventDefault`, and wheel input scrolls the document on pages.
4. Snap is active at desktop widths and inert below 768 px.
5. The site is navigable at 390 px: the menu opens, navigates, closes on link click and on `Escape`.
6. Locale switching keeps the current route and swaps the translated copy.
7. With `prefers-reduced-motion: reduce`, no `[data-reveal]` element is left hidden.
8. Browser back from a project detail restores the list's scroll offset.
9. `pnpm test:e2e` passes locally and in CI on a clean checkout.

## Non-goals

- Visual regression / screenshot diffing. (Fonts, GSAP easing and the custom cursor make it noise;
  revisit only if the hero starts regressing.)
- Unit-testing GSAP timelines or Vue composables. The behaviour that matters is observable in a
  browser; a unit test of `useScrollReveal` would assert our own implementation, not the contract.
- `@axe-core/playwright` audits, coverage thresholds, performance budgets (plan 05).
- A Firefox matrix. Chromium + WebKit covers the two engines that actually differ here (scroll-snap
  and `dvh` on iOS).
- Testing the old slide stage — it no longer exists.

## Anti-goals

- Tests that pass because the preview server answers 200 for every path (SPA fallback makes
  status-code assertions worthless).
- Text selectors that break the moment the Spanish copy loads.
- Retries papering over flakiness instead of fixing it.

## Constraints

- Vue 3.5 + Vite 8; `pnpm preview` serves the built site on port **4173** with SPA fallback.
- Node 24, pnpm 11.22.0 (pinned by `packageManager`), no test runner exists today.
- Runtime state is read from `localStorage` **before first paint** (`dreamdev:flavor`,
  `dreamdev:accent`, `dreamdev:locale`), falling back to `prefers-color-scheme` and
  `navigator.language`. Tests must pin all three or they are machine-dependent.
- `@vueuse/core`'s `useReducedMotion` reads `matchMedia('(prefers-reduced-motion: reduce)')`, which
  Playwright can emulate.
- Custom cursor sets `cursor: none` on pointer-fine devices only.

## Decisions

**D1. Playwright, not Cypress.** Multi-engine (WebKit is the point), first-class mobile emulation
with touch, built-in `webServer`, parallel workers, and it is the library the ecosystem maintains
most actively.

**D2. Two projects locally, a third in CI.** `desktop` = Desktop Chrome at 1280×800; `mobile` =
`devices['iPhone 13']` with `browserName: 'chromium'` (390×664, DPR 3, `hasTouch`, iOS UA — same
emulation, different engine). WebKit cannot launch on Omarchy/Arch: Playwright's bundle is linked
against Ubuntu 24.04's `libicu74`, `libxml2.so.2`, `libjxl0.8`, `libbacktrace.so.0`, while Arch ships
`icu 78`, `libjxl 0.13` — a soname gap that widens with every rolling update on either side. So
WebKit is added **only under CI**, where `ubuntu-latest` has the expected library set, and scoped with
`testMatch: /scroll\.spec\.ts$/` to the one spec where the engine changes the answer (snap and the
`defaultPrevented` probe). Firefox, tablets, and a full 3-engine matrix stay out of scope until they
are a real problem. Reproducing a WebKit failure locally is a one-off `podman run ... :v1.65.2-noble`,
not a gate.

**D3. Test the built site, never the dev server.** `webServer` runs `pnpm preview --port 4173`; the
`test:e2e` script runs `pnpm build` first. This tests the CSS as pruned, the bundle as split, and the
SPA fallback as deployed — the dev server differs in all three.

**D4. Determinism by fixture, not by luck.** One fixture injects the three `localStorage` keys via
`addInitScript` (before the app boots), sets `colorScheme: 'dark'`, `locale: 'en-US'`, and
`reducedMotion: 'reduce'`. Reduced motion by default also removes all GSAP timing races from 90% of
the suite; `motion.spec.ts` opts back in when it needs full animation.

**D5. Selectors: roles and labels first.** The suite runs pinned to English, so `getByRole('link', { name: 'Project Alpha' })`
is stable and reads well. `data-testid` is added only where a name is genuinely ambiguous — one on
each project card and one on the mobile menu trigger.

**D6. Wheel handling has two distinct assertions.** (a) *Synthetic*: dispatch a `cancelable` wheel
event and assert no listener set `defaultPrevented` — this is the actual "no hijack" contract, runs
in both projects. (b) *Behavioural*: `mouse.wheel` actually moves `window.scrollY` — **desktop
project only**, because WebKit's wheel dispatch varies by version and the method does not wait for
scrolling to finish (it must be polled with `expect.poll`, not read once).

**D7. No `beforeEach` navigation helper.** Each spec calls `page.goto()` itself so a failing test
names the URL that broke.

**D8. Failures are debuggable.** `trace: 'on-first-retry'`, `screenshot: 'only-on-failure'`, HTML
report uploaded as a CI artifact on failure, `retries: 2` in CI and `0` locally.

## Review Focus

1. **The old hijack sneaking back** — any component that adds a `wheel`/`touchmove` listener with
   `preventDefault` must fail D6(a), including the projects grid.
2. **Spanish locale leaking into selectors** — a test that only passes because the runner's browser
   is English is broken; the fixture must pin the locale on every test.
3. **Reduced motion leaving content invisible** — a reveal that never fires makes the page blank for
   those users; the assertion is "every `[data-reveal]` has opacity 1 after load", not "no error".
4. **Snap asserted at the wrong breakpoint** — the computed `scroll-snap-type` must be `y proximity`
   on desktop and `none` on mobile; asserting it only on desktop would let the mobile trap return.
5. **Back-button scroll restore** — an explicit scroll reset to top would pass a naive "returns to
   /projects" test while breaking the actual UX.
