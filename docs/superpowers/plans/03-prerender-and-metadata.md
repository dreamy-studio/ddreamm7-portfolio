# Prerender & Metadata Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the site as static HTML instead of an empty SPA shell — one document per route and per language, with translated per-route metadata, `hreflang` alternates, a sitemap, and a real 404 status — without changing what the site looks like or breaking a single existing URL.

**Architecture:** `vite-ssg` wraps the existing app factory: it renders every route to `dist/*.html` (Vercel `cleanUrls` serves `/skills` from `skills.html`), and its bundled `@unhead/vue` serialises `useHead()` per route. Language becomes a URL prefix (`/` English, `/es/…` Spanish) implemented as `route.alias`, so route names and every existing `<RouterLink>` stay untouched. `useLocale` derives from the path; i18n becomes a per-app factory so concurrent prerenders cannot race. `pnpm preview` is replaced by a small static server that mirrors Vercel's resolution rules, which is what makes the 404 contract testable.

**Tech Stack:** `vite-ssg@^29.1.0`, `@unhead/vue@^3.5.5`, Vue 3.5, vue-router 5, vue-i18n 11, Vite 8, Tailwind v4, Node 26, pnpm 12.28.0, Playwright.

**Spec:** `docs/superpowers/specs/prerender-and-metadata.md` — read it first; decisions D1–D14 are referenced by number below.

---

## Interfaces

These signatures are fixed by the plan. Build against them; do not redesign them mid-task.

```ts
// src/i18n/locale-path.ts
export const DEFAULT_LOCALE: 'en'
export const LOCALES: readonly ['en', 'es']
export function isLocale(v: unknown): v is SupportedLocale
export function localeFromPath(path: string): SupportedLocale      // '/es/skills' -> 'es'
export function stripLocale(path: string): string                  // '/es/skills' -> '/skills'
export function localizedPath(path: string, locale: SupportedLocale): string

// src/seo/site.ts
export const SITE_URL_FALLBACK: 'https://ddreamm7-portfolio.vercel.app'
export function resolveSiteUrl(explicit?: string): string          // trims trailing slash

// src/seo/usePageSeo.ts
export function usePageSeo(): void                                 // call once, in AppLayout

// src/i18n/index.ts
export function createI18nInstance(locale: SupportedLocale): I18n
```

---

## Drift log (2026-12-09)

Corrections discovered while executing. These override the task text above where they conflict.

1. **Task 1 absorbed part of Task 2.** `vite-ssg build` crashed on `document` / `localStorage` in
   `useTheme`, `useAccent`, `useLocale` and `useDeckSnap`. Minimal `typeof … !== 'undefined'` guards
   landed in `4aacd1f` to unblock the build. Task 2 therefore *formalises* them behind `isBrowser`
   rather than introducing them — its hydration spec and teeth check are unchanged and still required.
2. **`RouterOptions` is imported from `vite-ssg`, not `vue-router`.** `vue-router`'s `RouterOptions`
   requires `history`, which `ViteSSG` injects; `vite-ssg` exports the `PartialKeys<…, 'history'>`
   variant. Do not "correct" this import back.
3. **Prerendered titles are double-escaped.** `dist/index.html` ships
   `<title>DreamSpace — Game Programmer &amp;amp; Frontend Web Developer</title>`: vite-ssg parses the
   `index.html` template without decoding entities, then serialises escaped. Task 4 removes that static
   title, but **the same pipeline now handles unhead's `<title>`**, and the home title contains a bare
   `&`. Task 4 must assert the exact string in raw HTML (`Game Programmer &amp; Frontend`, one `&amp;`)
   and via `expect(page).toHaveTitle(...)` in the browser. A `/dream/i` matcher would not notice.
4. **`scrollBehavior` is still unguarded and still passes the build** — vite-ssg does not appear to call
   it during prerender. Guard it in Task 2 anyway; it is three lines and the failure would be
   environment-dependent.

5. **The console-warning hydration check is void — verified empirically (2026-12-10).** Vue's
   *production* build does not emit `Hydration completed but contains mismatches.`; the string survives
   in the bundle but sits behind `__VUE_PROD_HYDRATION_MISMATCH_DETAILS__`, which is off. Proof: a
   `<span>{{ typeof window === 'undefined' ? 'server' : 'client' }}</span>` planted in `AppLayout`
   prerendered as `server`, hydrated as `client` — a genuine, patched mismatch — and all 6
   `hydration.spec.ts` tests still passed. **A green run of that spec proves nothing.** It must be
   replaced (Task 2b) with prerender-vs-hydrate comparison, and its teeth check must be the planted
   marker *failing* it.

6. **The `> 200` sanity floor in Task 2b is wrong for `/contact`.** That page's social links are
   `<a aria-label>` wrapping inline SVG, so they contribute no text and the page collapses to ~161
   characters. Replaced with "the prerendered text contains the page's own `<h1>`" — route-agnostic and
   a stronger claim than a length floor.
7. **The footer rendered `new Date().getFullYear()` at setup.** Prerender bakes the build year, the
   client computes the current one: identical today, divergent the moment a built artifact outlives New
   Year, and a genuine hydration mismatch when it does. Fixed by baking `__BUILD_YEAR__` through Vite
   `define` (`src/build-env.d.ts`), so server and client carry the same literal. Found by the new
   comparison test, which is the point of having it.
8. **`router.push('/es/…')` from the English twin is a *duplicated* navigation (vue-router 5).**
   `isSameRouteLocation` compares the matched record and params, and an alias is "considered equal to the
   `RouteRecord` it is aliasing" — the URL prefix is not part of the comparison. The router therefore
   resolves `push()` to failure type 16 and the URL never changes. Fix: pass `force: true` in
   `useLocale().set()` (it is a documented `RouteLocationOptions` field). Verified against
   `vue-router@5.6.1`: `push('/es/projects/alpha')` from `/projects/alpha` returns type 16, with
   `force: true` it navigates. `route.path` *does* keep the `/es` prefix, so path-derived locale is safe.
   The alias/duplicate warning the task text warns about does **not** appear with this route table
   (the `not-found` record intentionally has no `/es` alias).
9. **`<html lang>` has no owner until Task 4.** The old `useLocale` wrote it as a side effect; the
   route-derived version only computes. Task 3 therefore sets it with
   `useHead({ htmlAttrs: { lang: () => locale.value } })` in `App.vue` — unhead is already installed by
   vite-ssg, so this serialises into every prerendered document. Task 4 must keep it when
   `usePageSeo` takes over the head.
10. **The Task 3 nav test needs the mobile disclosure.** Switching locale now navigates, which closes
    `#mobile-nav` (it watches `route.fullPath`), so the plan's bare `header` link click times out on the
    mobile project. The spec opens the panel first via a `clickNavLink` helper. Same for any future
    spec that clicks a header link after a route change.
11. **Task 4 must be the single `<html lang>` owner.** `App.vue` already emits `htmlAttrs.lang` (item 9).
    Move that into `usePageSeo` and delete it from `App.vue` rather than shipping two owners.
12. **Task 6's expected sitemap count is 20, not 12.** The plan's 12 predates project detail
    prerendering: 11 real routes × 2 locales (home, 4 static pages, 5 project details). The plan's
    filter `file !== '404.html'` also leaves `es/404.html` in — exclude any path ending in `404.html`.
13. **Task 7's raw-HTML regex cannot match Vue's SSR comment markers.** Prerendered output is
    `<h1 ...><!--[-->Skills<!--]--></h1>`, so `/<h1[^>]*>[^<]*Skills/i` fails. Strip comments
    (`html.replace(/<!--[\s\S]*?-->/g, '')`) before matching.
14. **Task 6's `.ts` import needs a compiler option.** `import { resolveSiteUrl } from '../src/seo/site.ts'`
    in `scripts/gen-sitemap.ts` requires `"allowImportingTsExtensions": true` in `tsconfig.node.json`
    (safe — `noEmit` is already true). Adding `scripts/**/*.ts` to that include also type-checks
    `scripts/serve-dist.ts`.
15. **JSON-LD `sameAs` must skip non-URL socials.** `profile.socials` includes `mailto:` and
    `tel:` entries; filter to `http(s)` hrefs. `jobTitle` must come from a reactive `t()` call or a
    literal, never module-scope i18n.

16. **Task 6 tsconfig include must also list imported src files.** Adding `scripts/**/*.ts` to
    `tsconfig.node.json` was not enough because `scripts/gen-sitemap.ts` imports
    `../src/seo/site.ts`; type-checking the script (TS6307) then required `src/seo/site.ts` to be
    in that project's file list. Fixed by adding `"src/seo/site.ts"` to `tsconfig.node.json`
    `include` (keeps the single source of truth for the URL). `scripts/serve-dist.ts` typechecked
    clean under the same include.

## Prerequisites
- `main` is at `5c2d713` (plan 02 archived). Branch: `feat/prerender-and-metadata`.
- `pnpm lint:check && pnpm build && pnpm test:e2e` is green: **55 passed, 7 skipped** locally.
- `pnpm test:e2e` builds first. **Never run bare `playwright test`** — it tests a stale `dist/`.
- The only pre-existing lint noise is one `vue/no-v-html` warning in `AboutSection.vue`. It stays.

---

## Task 1: Prerender the app and serve it honestly

The foundation. Everything downstream assumes the output shape and the test server that land here.

- [ ] **Step 1: Install the two dependencies**

```bash
pnpm add vite-ssg@^29.1.0 @unhead/vue@^3.5.5
```

`@unhead/vue` is a direct dependency on purpose (D7): `vite-ssg` bundles it, but pnpm's strict layout
means importing it without declaring it is an accident waiting to explode.

- [ ] **Step 2: Write `scripts/serve-dist.ts`**

A dependency-free static server with the same resolution rules as Vercel `cleanUrls` (D12). It is what
`pnpm preview` runs, so local preview and the Playwright suite exercise the real output.

```ts
import { createServer } from 'node:http'
import { createReadStream, existsSync, statSync } from 'node:fs'
import { extname, join, normalize, resolve } from 'node:path'

const ROOT = resolve('dist')
const argPort = process.argv.indexOf('--port')
const PORT = Number(argPort > -1 ? process.argv[argPort + 1] : process.env.PORT ?? 4173)

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.woff2': 'font/woff2',
}

/** `/skills` -> `skills.html`, `/es` -> `es.html`, `/` -> `index.html`.
 *  Unknown paths fall back to `404.html` with a real 404 status, like Vercel. */
function toFile(urlPath: string): string | null {
  const clean = decodeURIComponent(urlPath.split('?')[0].split('#')[0])
  const rel = normalize(clean).replace(/^(\.\.[/\\])+/, '').replace(/^\/+/, '')
  if (rel.includes('..')) return null
  const candidates = rel === '' ? ['index.html'] : [rel, `${rel}.html`, join(rel, 'index.html')]
  for (const c of candidates) {
    const file = join(ROOT, c)
    if (existsSync(file) && statSync(file).isFile()) return file
  }
  return null
}

createServer((req, res) => {
  const url = req.url ?? '/'
  const file = toFile(url)
  if (url !== '/' && existsSync(join(ROOT, url))) {
    // exact asset hit (hashed JS/CSS, favicon, sitemap) — served below
  }
  if (!file) {
    const notFound = join(ROOT, '404.html')
    if (existsSync(notFound)) {
      res.writeHead(404, { 'content-type': TYPES['.html'] })
      createReadStream(notFound).pipe(res)
      return
    }
    res.writeHead(404, { 'content-type': 'text/plain' })
    res.end('Not found')
    return
  }
  res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' })
  createReadStream(file).pipe(res)
}).listen(PORT, () => {
  console.log(`serving dist on http://localhost:${PORT}`)
})
```

Delete the dead `if (url !== '/' && …)` block above — it is a leftover from drafting and does nothing.
The `toFile` candidates already cover exact files, `*.html` and `*/index.html`.

- [ ] **Step 3: Point `preview` at it**

```json
"preview": "node scripts/serve-dist.ts"
```

`playwright.config.ts` needs **no change**: it already runs `pnpm preview --port ${PORT}`. Verify:

```bash
pnpm build && pnpm preview --port 4199
curl -s -o /dev/null -w '%{http_code}\n' http://localhost:4199/            # 200
curl -s -o /dev/null -w '%{http_code}\n' http://localhost:4199/nope        # 404
```

The second line will read `200` until Step 6 adds `404.html`. That is expected at this point.

- [ ] **Step 4: Configure `vite-ssg` in `vite.config.ts`**

```ts
import type { ViteSSGOptions } from 'vite-ssg'
// …
export default defineConfig({
  plugins: [vue(), tailwindcss()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  ssgOptions: {
    dirStyle: 'flat',        // /skills -> skills.html, /404 -> 404.html (D9)
    formatting: 'none',      // hashed asset URLs must not be rewritten
    beastiesOptions: false,  // critical-CSS inlining fights Tailwind v4's layering
  } satisfies ViteSSGOptions,
})
```

The `import type` is load-bearing: `ssgOptions` is a module augmentation that only exists once
`vite-ssg`'s types are in the program.

- [ ] **Step 5: Convert `src/main.ts` to the `ViteSSG` factory**

```ts
import { ViteSSG } from 'vite-ssg'
import type { RouteRecordRaw } from 'vue-router'
import App from './App.vue'
import { i18n } from './i18n'
import { routerOptions } from './router'
import { createI18nInstance } from './i18n'          // exists after Task 3; until then keep `i18n`
import { projects } from './data/projects'
import { localizedPath } from './i18n/locale-path'    // exists after Task 3
import { vHoverGsap } from './directives/vHoverGsap'
import '@fontsource-variable/inter'
import '@fontsource-variable/jetbrains-mono'
import './style.css'

const STATIC_PATHS = ['/', '/skills', '/projects', '/experience', '/contact', '/404']

export const createApp = ViteSSG(App, routerOptions, ({ app }) => {
  app.use(i18n)
  app.directive('hover-gsap', vHoverGsap)
})

/** Explicit, because in-app links resolve by route *name* and therefore always
 *  produce the unprefixed path — crawling them would never find `/es/…`. */
export function includedRoutes(_paths: string[], _routes: RouteRecordRaw[]): string[] {
  const base = [...STATIC_PATHS, ...projects.map((p) => `/projects/${p.slug}`)]
  return [...base, ...base.map((p) => localizedPath(p, 'es'))]
}
```

Until Task 3 exists, drop the third import and the `localizedPath` line and return `base` only. The
final version of this file is written in Task 3 Step 5; getting `vite-ssg` building here matters more
than its shape.

Also move `routerOptions` out of `src/router/index.ts` (it currently calls `createRouter`):

```ts
import type { RouterOptions } from 'vue-router'
import { routes } from './routes'

export const routerOptions: RouterOptions = {
  routes,
  scrollBehavior(to, _from, savedPosition) {
    if (savedPosition) return savedPosition
    if (to.hash) {
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      const offset = document.querySelector('header')?.getBoundingClientRect().height || 64
      return { el: to.hash, top: offset, behavior: reduce ? 'auto' : 'smooth' }
    }
    return { top: 0 }
  },
}
```

`ViteSSG` creates the router itself, so a pre-built router cannot be passed. Remove the `history`
import; `ViteSSG` injects the right one per environment.

- [ ] **Step 6: Prerender the 404**

`includedRoutes` already lists `/404`, which matches the catch-all route and writes `404.html` (D10).
Confirm after `pnpm build`:

```bash
ls dist/index.html dist/404.html dist/skills.html
```

- [ ] **Step 7: Reduce `vercel.json` (D9)**

```json
{
  "cleanUrls": true,
  "trailingSlash": false
}
```

The `/(.*)` → `/index.html` rewrite is deleted. It is the reason unknown paths answer 200 today.

- [ ] **Step 8: Verify the whole thing**

```bash
pnpm lint:check && pnpm build && pnpm test:e2e
```

Expected: build emits one HTML file per route plus `404.html`; the suite still reports **55 passed,
7 skipped** — no spec should need changing in this task except the two noted in Step 9.

Content must be in the HTML, not just the mount point:

```bash
grep -c 'Skills' dist/skills.html          # >= 1 — the section copy is prerendered
grep -c '<div id="app"></div>' dist/index.html   # 0 — the app is rendered, not empty
```

- [ ] **Step 9: Fix only what genuinely broke**

Two known consequences, both legitimate:

- `e2e/history.spec.ts` and `e2e/scroll.spec.ts` may need the server's 404 behaviour accounted for.
  If a spec fails with a 404 for a path that should exist, the *file naming* is wrong — fix
  `serve-dist.ts`, not the spec.
- `e2e/fixtures.ts` pins `dreamdev:locale`. Harmless in this task (locale is still client-side); it is
  removed in Task 3.

Do not add retries, do not widen timeouts, do not skip a spec to get to green.

- [ ] **Step 10: Commit**

```bash
git add -A
git commit -m "feat(ssg): prerender every route and serve dist like production"
```

---

## Task 2: Make the app safe to render in Node

Prerendering runs the app in jsdom. Module-scope `document` / `localStorage` / `matchMedia` access
either crashes the build or, worse, silently produces the wrong HTML.

- [ ] **Step 1: Guard the global-state composables**

`useTheme`, `useAccent` and `useLocale` all touch browser APIs from `ensureInit()` and from their
`watch` callbacks. Add one shared predicate and use it:

```ts
// src/composables/isBrowser.ts
export const isBrowser = typeof window !== 'undefined' && typeof document !== 'undefined'
```

In each composable, wrap every DOM write: `if (isBrowser) { … }`. Read `localStorage` /
`matchMedia` through `isBrowser` too — jsdom provides both, but a build with `mock: false` does not,
and the failure mode is a stack trace from inside a `watch`.

`useLocale` is rewritten wholesale in Task 3; guard it here anyway so this task stands on its own.

- [ ] **Step 2: Guard `scrollBehavior`**

`scrollBehavior` can run during the prerender's `router.push`. Return `{ top: 0 }` before touching
`window` or `document`:

```ts
scrollBehavior(to, _from, savedPosition) {
  if (!isBrowser) return { top: 0 }
  // …unchanged
}
```

- [ ] **Step 3: Audit the rest**

```bash
grep -rn "document\.\|window\.\|localStorage\|matchMedia" src --include=*.ts --include=*.vue | grep -v "useTheme\|useAccent\|useLocale\|isBrowser"
```

Everything that shows up must be inside `onMounted`, an event handler, or behind `isBrowser`.
`onMounted` does not run during SSR, so those are already safe. Report anything that is not.

- [ ] **Step 4: Add `e2e/hydration.spec.ts`**

A mismatched prerender is invisible in a screenshot and loud in the console. Pin the console:

```ts
import { test, expect } from './fixtures'

const ROUTES = ['/', '/skills', '/projects', '/projects/alpha', '/experience', '/contact']

for (const path of ROUTES) {
  test(`hydrates without mismatch on ${path}`, async ({ page }) => {
    const noise: string[] = []
    page.on('console', (msg) => {
      if (msg.type() === 'error' || msg.type() === 'warning') noise.push(msg.text())
    })
    page.on('pageerror', (err) => noise.push(err.message))

    await page.goto(path)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    expect(noise.filter((m) => /hydration|mismatch/i.test(m))).toEqual([])
  })
}
```

- [ ] **Step 5: Prove it has teeth**

Temporarily add to `AppLayout.vue`'s template:

```html
<span>{{ typeof window === 'undefined' ? 'server' : 'client' }}</span>
```

That renders differently on the server and the client. Run `pnpm test:e2e -- hydration.spec.ts`.
Expected: **every one of the six tests fails** with a hydration mismatch. Revert, confirm green.

If it stays green, the spec is not catching the console — fix the spec, do not delete it.

- [ ] **Step 6: Gate and commit**

```bash
pnpm lint:check && pnpm build && pnpm test:e2e
git add -A
git commit -m "fix(ssg): guard browser globals and pin hydration correctness"
```

---

## Task 2b: Replace the toothless hydration check

Triggered by Drift log item 5. `e2e/hydration.spec.ts` cannot see Vue's mismatch warnings in a
production build, so it passes whether or not the page hydrates correctly. Replace the mechanism; keep
the intent ("the prerendered page and the hydrated page agree").

- [ ] **Step 1: Rewrite `e2e/hydration.spec.ts`**

The production-safe signal is a **comparison**: render with JavaScript disabled (that is exactly the
prerendered HTML) and compare its text with the same page after hydration. Any divergence — a mismatch
Vue patched, a client-only value, a locale that flipped — shows up as a difference.

```ts
import { test, expect } from './fixtures'

const ROUTES = ['/', '/skills', '/projects', '/projects/alpha', '/experience', '/contact']

const collapse = (text: string | null) => (text ?? '').replace(/\s+/g, ' ').trim()

for (const path of ROUTES) {
  test(`server and client render agree on ${path}`, async ({ page, browser }) => {
    // Hydrated: what a visitor with JS sees.
    await page.goto(path)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    const hydrated = collapse(await page.locator('body').textContent())

    // Prerendered: the same URL with scripts off. No timing, no hydration.
    const origin = new URL(page.url()).origin
    const noJs = await browser.newContext({ javaScriptEnabled: false })
    const raw = await noJs.newPage()
    await raw.goto(`${origin}${path}`)
    const prerendered = collapse(await raw.locator('body').textContent())
    await noJs.close()

    expect(prerendered.length).toBeGreaterThan(200) // it is real content, not an empty shell
    expect(hydrated).toBe(prerendered)
  })
}
```

Compare `body`, not `main`: a mismatch planted outside the routed view still counts.

- [ ] **Step 2: Prove it has teeth — and this time watch it fail**

Temporarily add to `AppLayout.vue`'s **script** (a template-level `typeof window` does not type-check —
Vue resolves it as a component property):

```ts
const ssrMarker = typeof window === 'undefined' ? 'server' : 'client'
```

and render `<span class="sr-only">{{ ssrMarker }}</span>` inside the layout root. Rebuild and run
`pnpm test:e2e -- hydration.spec.ts`.

Expected: **all 12 tests fail**, `hydrated` reading `client` where `prerendered` reads `server`. Revert
and confirm green (67 passed, 7 skipped).

If it still passes, the comparison is not reading what it thinks it is — inspect the two strings
directly (log their lengths) before changing the assertion. A green teeth check is a bug report about
the test, not a success.

- [ ] **Step 3: Commit**

```bash
pnpm lint:check && pnpm build && pnpm test:e2e
git add -A
git commit -m "test(e2e): compare prerendered and hydrated output instead of console warnings"
```

---

## Task 3: Serve Spanish at `/es/…`

The decision in D2–D6, in one task, because route aliases, the i18n factory and the switcher only make
sense together.

- [ ] **Step 1: Write `src/i18n/locale-path.ts`**

```ts
import type { SupportedLocale } from './types'
import { SUPPORTED_LOCALES } from './types'

export const DEFAULT_LOCALE = 'en' as const
export const LOCALES = SUPPORTED_LOCALES

export function isLocale(value: unknown): value is SupportedLocale {
  return typeof value === 'string' && (LOCALES as readonly string[]).includes(value)
}

/** `/es/skills` -> `es`; anything unprefixed is the default locale. */
export function localeFromPath(path: string): SupportedLocale {
  const first = path.split('/')[1]
  return first === 'es' ? 'es' : DEFAULT_LOCALE
}

/** `/es/skills` -> `/skills`; the default locale is left as-is. */
export function stripLocale(path: string): string {
  return path === '/es' ? '/' : path.startsWith('/es/') ? path.slice(3) : path
}

export function localizedPath(path: string, locale: SupportedLocale): string {
  const bare = stripLocale(path)
  if (locale === DEFAULT_LOCALE) return bare
  return bare === '/' ? '/es' : `/es${bare}`
}
```

- [ ] **Step 2: Alias every route (D4)**

In `src/router/routes.ts`, keep the records exactly as they are and export an alias-decorated array:

```ts
import { localizedPath } from '@/i18n/locale-path'

/** Spanish lives at `/es/…` through aliases, so every route *name* stays unique
 *  and every existing `<RouterLink :to="{ name }">` keeps working (D4). */
export const routes: RouteRecordRaw[] = rawRoutes.map((route) => ({
  ...route,
  alias: localizedPath(route.path, 'es'),
}))
```

`localizedPath` over a pattern like `/:pathMatch(.*)*` yields `/es/:pathMatch(.*)*`, which is what we
want. Watch for vue-router's "duplicated route path" warning in the build output — if it appears, the
catch-all alias is colliding and the `/es` prefix needs the alias dropped for `not-found`.

- [ ] **Step 3: i18n becomes a factory (D5)**

```ts
// src/i18n/index.ts
export function createI18nInstance(locale: SupportedLocale) {
  return createI18n<[MessageSchema], SupportedLocale>({
    legacy: false,
    globalInjection: true,
    locale,
    fallbackLocale: 'en',
    messages: { en, es },
  })
}
```

Delete the module-scope `i18n` export and fix its two importers (`src/main.ts`,
`src/composables/useLocale.ts`). Nothing else imports it.

- [ ] **Step 4: Rewrite `useLocale` as route-derived (D6)**

```ts
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { DEFAULT_LOCALE, localeFromPath, localizedPath } from '@/i18n/locale-path'
import type { SupportedLocale } from '@/i18n/types'

/** The URL is the only source of truth (D3): no `navigator.language`, no
 *  localStorage, no redirect. `set`/`toggle` navigate; they do not switch state. */
export function useLocale() {
  const route = useRoute()
  const router = useRouter()

  const locale = computed<SupportedLocale>(() => localeFromPath(route.path))

  function set(next: SupportedLocale) {
    const target = localizedPath(route.path, next)
    if (target !== route.path) router.push({ path: target, hash: route.hash, query: route.query })
  }

  function toggle() {
    set(locale.value === DEFAULT_LOCALE ? 'es' : DEFAULT_LOCALE)
  }

  return { locale, set, toggle }
}
```

`refreshDocumentMeta()` is gone — `useHead` owns the document title from Task 4 onward.

- [ ] **Step 5: Write the final `src/main.ts`**

```ts
import { ViteSSG } from 'vite-ssg'
import type { RouteRecordRaw } from 'vue-router'
import App from './App.vue'
import { createI18nInstance } from './i18n'
import { localeFromPath } from './i18n/locale-path'
import { routerOptions } from './router'
import { useTheme } from './composables/useTheme'
import { useAccent } from './composables/useAccent'
import { vHoverGsap } from './directives/vHoverGsap'
import { projects } from './data/projects'
// …font + style imports unchanged

const STATIC_PATHS = ['/', '/skills', '/projects', '/experience', '/contact', '/404']

export const createApp = ViteSSG(
  App,
  routerOptions,
  ({ app, router }) => {
    const i18n = createI18nInstance(localeFromPath(router.currentRoute.value.path))
    app.use(i18n)
    app.directive('hover-gsap', vHoverGsap)

    // Per-app instance, so this is a write to *this* render's locale only (D5).
    router.afterEach((to) => {
      i18n.global.locale.value = localeFromPath(to.path)
    })

    // Theme/accent are client state; the composables no-op outside the browser (Task 2).
    useTheme()
    useAccent()
  },
)

export function includedRoutes(_paths: string[], _routes: RouteRecordRaw[]): string[] {
  const base = [...STATIC_PATHS, ...projects.map((p) => `/projects/${p.slug}`)]
  return [...base, ...base.map((p) => localizedPath(p, 'es'))]
}
```

The `router.afterEach` runs during the prerender's `router.push` too, which is what puts the right
strings in `/es/skills.html`.

- [ ] **Step 6: Re-prefix in-app navigation (D4)**

Links resolve by name, so from `/es/projects` a click on "Skills" produces `/skills` and would drop the
language. One guard fixes it everywhere:

```ts
router.beforeEach((to, from) => {
  if (from === START_LOCATION_NORMALIZED) return true          // first load: URL wins
  const current = localeFromPath(from.path)
  const expected = localizedPath(to.path, current)
  if (expected !== to.path) return { path: expected, hash: to.hash, query: to.query }
  return true
})
```

Register it **before** the `afterEach` in the same setup callback. Import
`START_LOCATION_NORMALIZED` from `vue-router`.

- [ ] **Step 7: Switch the header links over**

Nothing to change in `NavSections`/`isNavItemCurrent` — route names are identical. Confirm by hand in
`pnpm dev`: go to `/es/skills`, click each header and footer link, and check the URL keeps `/es`.

- [ ] **Step 8: Update the two specs whose contract changed**

`e2e/i18n.spec.ts`: switching locale now changes the URL and does not reload.

```ts
test('switching locale moves to the /es URL and translates', async ({ page }) => {
  await page.goto('/projects/alpha')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/project alpha/i)

  await switchToSpanish(page)

  await expect(page).toHaveURL(/\/es\/projects\/alpha$/)
  await expect(page.getByRole('heading', { level: 1 })).not.toHaveText(/project alpha/i)
  await expect(page.locator('html')).toHaveAttribute('lang', 'es')
})

test('language survives navigation across routes', async ({ page }) => {
  await page.goto('/es')
  await page.locator('header').getByRole('link', { name: /proyectos/i }).click()
  await expect(page).toHaveURL(/\/es\/projects$/)
  await expect(page.locator('html')).toHaveAttribute('lang', 'es')
})
```

`e2e/fixtures.ts`: drop the `dreamdev:locale` pin and say why in a comment (the URL decides now).
Keep flavor and accent — those are still client-only state.

`e2e/routes.spec.ts`: add the Spanish variants of the route table:

```ts
{ path: '/es', heading: /hola|hi,/i },          // use the real `hero` copy from es.json
{ path: '/es/skills', heading: /habilidades/i },
{ path: '/es/projects', heading: /proyectos/i },
{ path: '/es/projects/alpha', heading: /project alpha/i },
{ path: '/es/experience', heading: /experiencia/i },
{ path: '/es/contact', heading: /contacto/i },
```

Read the exact strings out of `es.json` — do not invent them and do not edit `es.json` to fit a test.

- [ ] **Step 9: Gate, verify prerendered Spanish, commit**

```bash
pnpm lint:check && pnpm build && pnpm test:e2e
grep -o '<html[^>]*>' dist/es/skills.html     # lang="es"
grep -c 'Habilidades' dist/es/skills.html     # >= 1
ls dist/es.html dist/es/skills.html dist/es/projects/alpha.html
git add -A
git commit -m "feat(i18n): serve spanish at /es through route aliases"
```

Expected suite: 55 + the new `/es` route tests + 1 hydration spec ×2 projects. Report the actual
numbers; do not treat a changed total as a failure.

---

## Task 4: Per-route metadata

- [ ] **Step 1: Add the copy to both locale files (D8)**

`en.json` and `es.json` get the same structure — the build fails otherwise, by design.

```jsonc
"site": {
  "name": "dreamdev",              // new: used for og:site_name
  "title": "…",                    // existing
  "description": "…"               // existing
},
"seo": {
  "home":       { "title": "dreamdev — Game Programmer & Frontend Web Developer", "description": "…" },
  "skills":     { "title": "Skills — dreamdev", "description": "…" },
  "projects":   { "title": "Projects — dreamdev", "description": "…" },
  "experience": { "title": "Experience — dreamdev", "description": "…" },
  "contact":    { "title": "Contact — dreamdev", "description": "…" },
  "notFound":   { "title": "404 — dreamdev", "description": "…" }
}
```

Descriptions: 120–160 characters, written for a search result, not a slogan. They must describe the
page and mention the discipline ("gameplay programming", "frontend"). Project detail pages reuse
`projects.items.<slug>.description` as the meta description — it already exists.

- [ ] **Step 2: Write `src/seo/site.ts`**

```ts
export const SITE_URL_FALLBACK = 'https://ddreamm7-portfolio.vercel.app'

/** One base for canonical, hreflang, og:url and the sitemap (D13). */
export function resolveSiteUrl(explicit?: string): string {
  return (explicit || SITE_URL_FALLBACK).replace(/\/+$/, '')
}
```

- [ ] **Step 3: Write `src/seo/usePageSeo.ts`**

Called once, from `AppLayout.vue`'s setup. It must run during the prerender — a composable that only
works after `onMounted` produces empty `<title>` tags in the output.

```ts
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useHead } from '@unhead/vue'
import { useI18n } from 'vue-i18n'
import { localeFromPath, localizedPath } from '@/i18n/locale-path'
import { resolveSiteUrl } from './site'
import { getProject } from '@/data/projects'
import { profile } from '@/data/profile'          // existing export; adjust to the real shape

const SITE_URL = resolveSiteUrl(import.meta.env.VITE_SITE_URL)
const SEO_KEYS = { home: 'home', skills: 'skills', projects: 'projects',
  experience: 'experience', contact: 'contact', 'not-found': 'notFound' } as const

export function usePageSeo() {
  const route = useRoute()
  const { t, locale } = useI18n()

  const page = computed(() => {
    if (route.name === 'project') {
      const project = getProject(String(route.params.slug))
      return project
        ? { title: `${t(`projects.items.${project.slug}.title`)} — ${t('site.name')}`,
            description: t(`projects.items.${project.slug}.description`) }
        : { title: t('seo.notFound.title'), description: t('seo.notFound.description') }
    }
    const key = SEO_KEYS[(route.name as keyof typeof SEO_KEYS) ?? 'home'] ?? 'home'
    return { title: t(`seo.${key}.title`), description: t(`seo.${key}.description`) }
  })

  const canonical = computed(() => `${SITE_URL}${route.path === '/' ? '' : route.path}`)

  useHead(() => {
    const current = localeFromPath(route.path)
    const en = localizedPath(route.path, 'en')
    const es = localizedPath(route.path, 'es')
    const alternate = (path: string, hreflang: string) => ({ rel: 'alternate', href: `${SITE_URL}${path === '/' ? '' : path}`, hreflang })

    return {
      htmlAttrs: { lang: current },
      title: page.value.title,
      link: [
        { rel: 'canonical', href: canonical.value },
        alternate(en, 'en'),
        alternate(es, 'es'),
        alternate(en, 'x-default'),
      ],
      meta: [
        { name: 'description', content: page.value.description },
        { property: 'og:type', content: route.name === 'project' ? 'article' : 'website' },
        { property: 'og:site_name', content: t('site.name') },
        { property: 'og:title', content: page.value.title },
        { property: 'og:description', content: page.value.description },
        { property: 'og:url', content: canonical.value },
        { property: 'og:locale', content: current === 'es' ? 'es_ES' : 'en_US' },
        { name: 'twitter:card', content: 'summary' },
        { name: 'twitter:title', content: page.value.title },
        { name: 'twitter:description', content: page.value.description },
        ...(route.name === 'not-found' ? [{ name: 'robots', content: 'noindex' }] : []),
      ],
      script: route.name === 'home'
        ? [{ type: 'application/ld+json', textContent: JSON.stringify(profileJsonLd) }]
        : [],
    }
  })

  // `locale` is referenced so the composer re-runs on language change.
  void locale
}
```

`profileJsonLd` is a `Person` node built from `src/data/profile.ts` (name, jobTitle, url, `sameAs` =
the social hrefs). Build it once at module scope; it is static data (D14).

`useHead` must be called with a **function** so it re-evaluates when the route, locale or project
changes. Verify the import of `getProject`/`profile` against the real exports before writing this.

- [ ] **Step 4: Call it once**

In `src/components/layout/AppLayout.vue` setup: `usePageSeo()`. Not per-view — one composable deriving
from `route.name` keeps titles from drifting between views.

- [ ] **Step 5: Clean `index.html`**

Remove the hardcoded `<meta name="description">` and `<title>`. Keep `<html lang="en" class="mocha">` and
the `history.scrollRestoration` script (both are pre-JS defaults) and leave a comment that `useHead`
owns the head from here on. Without this, `/es/skills.html` ships two descriptions.

- [ ] **Step 6: Verify in the built output**

```bash
pnpm build
grep -o '<title>[^<]*</title>' dist/skills.html dist/es/skills.html dist/projects/alpha.html
grep -c 'rel="canonical"' dist/es/skills.html
grep -o 'hreflang="[^"]*"' dist/es/skills.html | sort -u
grep -c 'application/ld+json' dist/index.html
```

Expected: distinct translated titles; one canonical; `en`, `es`, `x-default`; one JSON-LD block on the
home page only.

- [ ] **Step 7: Gate and commit**

```bash
pnpm lint:check && pnpm build && pnpm test:e2e
git add -A
git commit -m "feat(seo): per-route titles, canonical, hreflang and social cards"
```

---

## Task 5: A real 404 status

- [ ] **Step 1: Confirm the prerendered 404 is `noindex`**

```bash
grep -c 'noindex' dist/404.html        # 1
```

If it is missing, the `route.name === 'not-found'` branch in `usePageSeo` is not matching `/404`.
Fix the branch, not the assertion.

- [ ] **Step 2: Assert the status, which is now meaningful**

Plan 02 deliberately avoided HTTP-status assertions because the SPA fallback answered 200 for
everything (`docs/superpowers/archive/specs/quality-gates-playwright.md`, anti-goals). That reason is
gone. In `e2e/routes.spec.ts`, add:

```ts
test('unknown paths answer 404, not 200', async ({ page }) => {
  const response = await page.goto('/definitely-not-a-route')
  expect(response?.status()).toBe(404)
  await expect(page.getByRole('heading', { level: 1 })).toContainText('404')
})

test('every real route answers 200', async ({ page }) => {
  for (const path of ['/', '/skills', '/es', '/es/projects', '/es/projects/alpha']) {
    const response = await page.goto(path)
    expect(response?.status(), path).toBe(200)
  }
})
```

- [ ] **Step 3: Gate and commit**

```bash
pnpm lint:check && pnpm build && pnpm test:e2e
git add -A
git commit -m "test(e2e): assert a real 404 status now that prerender replaces the rewrite"
```

---

## Task 6: Sitemap and robots

- [ ] **Step 1: Write `scripts/gen-sitemap.ts` (D11)**

Generate from the emitted files, so the sitemap cannot list a page that failed to render.

```ts
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { resolveSiteUrl } from '../src/seo/site.ts'

const DIST = 'dist'
const site = resolveSiteUrl(process.env.VITE_SITE_URL)

function htmlFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) return htmlFiles(full)
    return entry.name.endsWith('.html') ? [full] : []
  })
}

const urls = htmlFiles(DIST)
  .map((file) => relative(DIST, file).replace(/\\/g, '/'))
  .filter((file) => file !== '404.html')
  .map((file) => (file === 'index.html' ? '/' : `/${file.replace(/\.html$/, '')}`))
  .sort()

const sitemap = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
  ...urls.map((path) => {
    const base = path.startsWith('/es') ? path.slice(3) || '/' : path
    const en = `${site}${base === '/' ? '' : base}`
    const es = `${site}${base === '/' ? '/es' : `/es${base}`}`
    return `  <url><loc>${site}${path === '/' ? '' : path}</loc>` +
      `<xhtml:link rel="alternate" hreflang="en" href="${en}"/>` +
      `<xhtml:link rel="alternate" hreflang="es" href="${es}"/>` +
      `<xhtml:link rel="alternate" hreflang="x-default" href="${en}"/></url>`
  }),
  '</urlset>',
  '',
].join('\n')

writeFileSync(join(DIST, 'sitemap.xml'), sitemap)
writeFileSync(
  join(DIST, 'robots.txt'),
  ['User-agent: *', 'Allow: /', `Sitemap: ${site}/sitemap.xml`, ''].join('\n'),
)
console.log(`sitemap: ${urls.length} urls`)
```

Node 26 strips types natively, so `node scripts/gen-sitemap.ts` needs no build step. The relative
`../src/seo/site.ts` import is deliberate: no `@/` alias, no bundler.

- [ ] **Step 2: Wire it into `build`**

```json
"build": "vue-tsc -b && vite-ssg build && node scripts/gen-sitemap.ts"
```

- [ ] **Step 3: Teach TypeScript about `scripts/`**

`vue-tsc -b` must not choke on the new files. In `tsconfig.node.json`, add:

```json
"include": ["vite.config.ts", "scripts/**/*.ts"]
```

- [ ] **Step 4: Verify**

```bash
pnpm build
grep -c '<url>' dist/sitemap.xml        # 12: 6 pages x 2 locales
grep -c '404' dist/sitemap.xml          # 0
cat dist/robots.txt
```

- [ ] **Step 5: Gate and commit**

```bash
pnpm lint:check && pnpm build && pnpm test:e2e
git add -A
git commit -m "feat(seo): generate sitemap and robots from the built pages"
```

---

## Task 7: Pin the metadata contract

- [ ] **Step 1: Write `e2e/seo.spec.ts`**

```ts
import { test, expect } from './fixtures'

test('html carries prerendered content before scripts run', async ({ page }) => {
  const response = await page.request.get('/skills')
  const html = await response.text()
  expect(html).toMatch(/<h1[^>]*>[^<]*Skills/i)
  expect(html).toMatch(/<title>[^<]*Skills/i)
})

test('routes ship distinct translated titles', async ({ page }) => {
  await page.goto('/experience')
  await expect(page).toHaveTitle(/Experience/i)
  await page.goto('/es/experience')
  await expect(page).toHaveTitle(/Experiencia/i)
})

test('canonical follows the URL', async ({ page }) => {
  await page.goto('/es/projects')
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/es\/projects$/)
})

test('hreflang alternates point both ways', async ({ page }) => {
  await page.goto('/projects')
  const alternates = page.locator('link[rel="alternate"][hreflang]')
  await expect(alternates).toHaveCount(3)
  await expect(page.locator('link[hreflang="es"]')).toHaveAttribute('href', /\/es\/projects$/)
  await expect(page.locator('link[hreflang="x-default"]')).toHaveAttribute('href', /\/projects$/)
})

test('sitemap lists both languages and no 404', async ({ page }) => {
  const xml = await (await page.request.get('/sitemap.xml')).text()
  expect(xml).toContain('<loc>')
  expect(xml).toContain('/es/skills')
  expect(xml).not.toContain('404')
})

test('home page ships Person JSON-LD', async ({ page }) => {
  await page.goto('/')
  const json = await page.locator('script[type="application/ld+json"]').first().textContent()
  expect(JSON.parse(json ?? '{}')['@type']).toBe('Person')
})
```

- [ ] **Step 2: Prove the prerender test has teeth**

`page.request.get` reads the raw HTML — no JavaScript. Temporarily remove `'useHead'`… simpler and
equally decisive: change `dist/skills.html`'s `<h1>` text with `sed`, run only that test, and watch it
fail. Then `pnpm build` again to restore.

- [ ] **Step 3: Gate and commit**

```bash
pnpm lint:check && pnpm build && pnpm test:e2e
git add -A
git commit -m "test(e2e): pin prerendered content, metadata and sitemap"
```

---

## Task 8: Document the new shape

- [ ] **Step 1: `AGENTS.md`**

- Commands: `build` now runs `vite-ssg build` + the sitemap script; `preview` serves `dist/` through
  `scripts/serve-dist.ts` (clean URLs, real 404), **not** `vite preview`.
- A new bullet under conventions: locale is the URL prefix (`/es/…`), derived via `Route.alias`; never
  add a `:locale` param or duplicate route names. `SITE_URL` comes from `VITE_SITE_URL`
  (default `https://ddreamm7-portfolio.vercel.app`).
- A new bullet: page metadata is `usePageSeo()` in `AppLayout` + `seo.*` keys in the locale files;
  never write `document.title` by hand.
- A new bullet: SSR safety — anything touching `window`/`document`/`localStorage` at module scope or in
  `setup()` breaks the build; use `isBrowser` or `onMounted`. `e2e/hydration.spec.ts` is the guard.

- [ ] **Step 2: `docs/superpowers/README.md`**

Move `03` from "Next — not yet written" into "Landed" with the spec/plan links, and correct the "Where
the project stands" row that says the site is client-rendered only. Leave 04 and 05 in place.

- [ ] **Step 3: Gate and commit**

```bash
pnpm lint:check && pnpm build && pnpm test:e2e
git add -A
git commit -m "docs: describe prerender, locale urls and the static preview server"
```

---

## Done when

- `pnpm lint:check && pnpm build && pnpm test:e2e` is green, with the 404 spec passing.
- `dist/` contains one HTML file per route per locale, plus `404.html`, `sitemap.xml`, `robots.txt`.
- Every HTML file has a translated `<title>`, one description, a canonical and three alternates.
- `/es/skills` renders Spanish copy in the HTML source; `/` renders English.
- Unknown paths answer 404 in `pnpm preview`, and CI (once pushed) stays green.

## Risks worth naming

1. **`vite-ssg` + Vite 8 + rolldown.** The peer range allows it, but Vite 8 is young and vite-ssg
   bundles `rollup`-era plugins. If `vite-ssg build` fails inside its bundling step, the fallback is
   `@vitejs/plugin-legacy`-style manual prerender — stop and report rather than fighting it for hours.
2. **Critical CSS inlining (`beasties`) against Tailwind v4.** Disabled in Task 1 Step 4 for that
   reason. If the disabled flag breaks the build, drop the option entirely.
3. **Route alias + catch-all.** vue-router may warn about a duplicated path for
   `/es/:pathMatch(.*)*`. If it does, give the not-found record no alias and let `/es/<junk>` fall
   through to the English 404 — that is an acceptable outcome, and it is a decision to record.
4. **`vite preview` divergence.** `scripts/serve-dist.ts` is now the only local server. If a page works
   in dev but 404s in `pnpm preview`, the output filename is wrong — read `ls dist`, not the spec.

## Appendix: domain rename (decided names, deliberately not in this plan)

The rename targets are decided (2026-12-09), and both were verified unclaimed:

| Thing | Now | Target |
|---|---|---|
| GitHub repo | `dreamy-studio/ddreamm7-portfolio` | `dreamy-studio/dreamystudio-portfolio` |
| Vercel project | `ddreamm7-portfolio` | `dreamystudio` |
| Production host | `ddreamm7-portfolio.vercel.app` | `dreamystudio.vercel.app` |

The two names are decoupled on purpose: the Vercel name becomes a public URL and wants to be short; the
repo name is read in a list of repositories and wants to be explicit. `dreamy-studio` as a repo name is
out either way — a profile README repo must be named exactly `<username>/<username>`.

Nothing in this plan should pre-empt the rename, and nothing should make it harder.

What plan 03 guarantees so the rename stays cheap:

- One base URL, in `src/seo/site.ts`, read through `resolveSiteUrl()`. Canonical, `hreflang`, `og:url`
  and `sitemap.xml` all derive from it.
- Every absolute URL in the build comes from that base — there is no second hardcoded host anywhere.
- The base is `VITE_SITE_URL`, which Vercel serves into the build without a code change.

When the rename happens (its own small task, not now):

1. **Rename the GitHub repo first.** GitHub keeps a 301 from the old repo path, so clones and links
   survive. `gh repo rename dreamystudio-portfolio -R dreamy-studio/ddreamm7-portfolio`, then update the
   local remote.
2. **Claim the Vercel name early** — `.vercel.app` subdomains are global and first-come, unclaimed is not
   reserved. Rename the Vercel project to `dreamystudio`.
3. **Flip the base and redeploy.** Set `VITE_SITE_URL=https://dreamystudio.vercel.app` in Vercel's project
   env, redeploy. Canonical, `hreflang`, `og:url` and the sitemap all move in one build.
4. **Do not assume the old host can redirect.** Renaming a Vercel project releases the old `*.vercel.app`
   subdomain, and you cannot 301 a hostname you no longer control — verify at the time whether the old
   URL still resolves. If it does not, anything already indexed points at dead URLs, which is exactly
   why a **custom domain** (`dreamystudio.dev` / `.com`) is the better long-term canonical: the
   `.vercel.app` host then becomes an implementation detail and the next rename costs nothing.
5. Submit the new sitemap in Search Console and keep whatever redirect exists in place.

Do not add `dreamystudio.vercel.app` to this plan's code, sitemap or defaults: the old host is the real
one today, and a canonical pointing at a host that does not exist is worse than no canonical at all.

