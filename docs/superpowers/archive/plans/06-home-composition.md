# Home Composition Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or
> superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Put every section on `/` (Skills, a capped Projects preview with "View all projects",
Experience, Contact), delete the three thin routes that duplicate them, and leave `/projects` plus the
project detail pages as the only secondary URLs.

**Architecture:** The existing section components are reused unchanged on the home page; Projects uses
the `limit` prop plan 04 added. The router loses three records and the three views are deleted. Navigation
becomes four in-page anchors plus one real route, and the locale guard is corrected so hash targets on
`/es` are not cancelled. No redirect layer: the deleted URLs return the real 404.

**Tech Stack:** Vue 3, vue-router 5, vue-i18n 11, vite-ssg, Playwright.

**Spec:** `docs/superpowers/specs/home-composition.md` — read it first; it records why each section is
placed where it is and why the routes are deleted rather than redirected.

## Global Constraints

- No new content: copy, project data and locale keys stay as they are (both locale files stay
  structurally identical).
- No redirects, no stub documents, no `vercel.json` changes.
- Home keeps exactly one `h1`; merged sections use `h2`.
- Gate for every task: `pnpm lint:check && pnpm build && pnpm test:e2e`. Never run bare
  `playwright test` (it tests a stale `dist/`).
- One commit per task. Do not push, open a PR or merge without approval.
- Starts after plan 05 (design system) and after plan 04 merged. Baseline before Task 1: the design
  system suite (113 + the tests plans 05 adds) all green.

## Review Focus

1. **The `/es` anchor trap.** `src/main.ts`'s locale guard returns `false` when the rewritten path equals
   the current path, which would silently kill every hash link on `/es`. Task 2 fixes it and a test fails
   if it regresses.
2. **Old URLs must 404, not 200.** All six removed paths (English and Spanish) are asserted.
3. **Hash landing under the sticky header.** The router already offsets `to.hash`; the navigation spec
   checks the section is in the viewport after the click.
4. **One reveal owner per page.** `ProjectsSection` must not run its own `useScrollReveal` on home while
   `HomeView` runs one; otherwise cards animate twice or stay hidden.
5. **URL counts.** 14 indexable URLs and 14 PNG cards; the sitemap and `dist/og` must not keep the old
   pages.

---

### Task 1: Put the sections on the home page

**Files:**
- Modify: `src/views/HomeView.vue`, `src/components/layout/AppLayout.vue`,
  `src/components/sections/SkillsSection.vue`, `src/components/sections/ExperienceSection.vue`,
  `src/components/sections/ContactSection.vue`, `src/components/sections/ProjectsSection.vue`,
  `src/views/ProjectsView.vue`
- Test: `e2e/home-sections.spec.ts` (create)

**Interfaces:**
- Consumes: `ProjectsSection` props `{ limit?: number; level?: 1 | 2 }` (plan 04), `SectionHeading`
  props `{ eyebrow?: string; level?: 1 | 2 | 3 }` (plan 05).
- Produces: `SkillsSection`, `ExperienceSection`, `ContactSection` accept `level?: 1 | 2 | 3` (default 1)
  and forward it to `SectionHeading`. The prop is temporary — Task 2 deletes it once the standalone views
  are gone.

- [ ] **Step 1: Write the failing spec**

`e2e/home-sections.spec.ts`:

```ts
import { test, expect } from './fixtures'

const IDS = ['hero', 'about', 'skills', 'projects', 'experience', 'contact']

for (const path of ['/', '/es']) {
  test(`${path} holds the six sections in order`, async ({ page }) => {
    await page.goto(path)
    const ids = await page.locator('main section[id]').evaluateAll((els) => els.map((el) => el.id))
    expect(ids).toEqual(IDS)
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
  })
}

test('projects is a capped preview with a way out', async ({ page }) => {
  await page.goto('/')
  const section = page.locator('#projects')
  await expect(section.getByTestId('project-card')).toHaveCount(3)
  await expect(section.getByRole('link', { name: /view all|ver todos/i }))
    .toHaveAttribute('href', '/projects')
})
```

- [ ] **Step 2: Run it and confirm it fails**

Run: `pnpm build && pnpm exec playwright test e2e/home-sections.spec.ts --project=desktop`
Expected: FAIL — `main section[id]` is `['hero', 'about']`, so the ordered-list assertion fails on both
`/` and `/es`. Always build first; the spec runs against `dist/`, never a stale one.

- [ ] **Step 3: Compose `HomeView`**

Render `HeroSection`, `AboutSection`, `SkillsSection`, `ProjectsSection` with `:limit="3"` and
`:level="2"`, `ExperienceSection`, `ContactSection`. Keep the skip link and the deck/reveal setup.

- [ ] **Step 4: Add the temporary `level` prop to the three sections**

`SkillsSection`, `ExperienceSection` and `ContactSection` currently hardcode `:level="1"`; About already
defaults to `2`. Give all three
`withDefaults(defineProps<{ level?: 1 | 2 | 3 }>(), { level: 1 })` and forward `:level="level"` to
`SectionHeading`, then pass `:level="2"` from `HomeView` so the merged sections are `h2` under the hero's
`h1`. The default of `1` leaves the standalone views untouched until Task 2 deletes them.

- [ ] **Step 5: One reveal owner**

Remove `useScrollReveal` (and its imports/ref) from `ProjectsSection`; add
`useScrollReveal(root)` to `ProjectsView` with a `root` template ref around `<ProjectsSection :level="1" />`,
matching the other view components. `HomeView`'s existing `useScrollReveal(deck)` then owns the whole page.

- [ ] **Step 6: Six active sections and the contact height**

`AppLayout`: `useActiveSection(['hero', 'about', 'skills', 'projects', 'experience', 'contact'])`.
`ContactSection`: replace `min-h-[calc(100dvh-var(--header-h))] … items-center` with `py-16 sm:py-24`,
matching the other sections.

- [ ] **Step 7: Run the new spec, then the gate**

Run: `pnpm build && pnpm exec playwright test e2e/home-sections.spec.ts`
Expected: PASS. Then `pnpm lint:check && pnpm build && pnpm test:e2e` → green (the old routes still
render their own `h1`, because their views pass `level="1"` implicitly through the default).

- [ ] **Step 8: Commit**

```bash
git add src/views/HomeView.vue src/views/ProjectsView.vue src/components/layout/AppLayout.vue \
  src/components/sections e2e/home-sections.spec.ts
git commit -m "feat(home): compose all sections on the deck"
```

---

### Task 2: Delete the three routes and rewire navigation

**Files:**
- Modify: `src/router/routes.ts`, `src/router/nav.ts`, `src/main.ts`, `src/components/sections/HeroSection.vue`,
  `src/components/sections/AboutSection.vue`, `src/components/sections/{Skills,Experience,Contact}Section.vue`
- Delete: `src/views/SkillsView.vue`, `src/views/ExperienceView.vue`, `src/views/ContactView.vue`
- Test: `e2e/routes.spec.ts`, `e2e/navigation.spec.ts`, `e2e/i18n.spec.ts`, `e2e/history.spec.ts`,
  `e2e/hydration.spec.ts`, `e2e/motion.spec.ts`, `e2e/seo.spec.ts`

**Interfaces:**
- Consumes: the six-section home from Task 1.
- Produces: `NAV_SECTIONS` = About `#about`, Skills `#skills`, Projects route `projects`, Experience
  `#experience`, Contact `#contact`. `isNavItemCurrent` also reports Projects current when the home
  `activeSection` is `projects`, and any anchor key current when it matches `activeSection` on home.

- [ ] **Step 1: Update the specs to the target behaviour (red)**

- `routes.spec.ts`: drop the six removed entries from the table; add

  ```ts
  for (const path of ['/skills', '/experience', '/contact', '/es/skills', '/es/experience', '/es/contact']) {
    const response = await page.goto(path)
    expect(response?.status(), path).toBe(404)
    await expect(page.getByRole('heading', { level: 1 })).toContainText('404')
  }
  ```

  and change the 200-run to `['/', '/projects', '/es', '/es/projects', '/es/projects/dark-forest']`.

- `navigation.spec.ts`: the mobile "opens, navigates and closes" test clicks **Projects** and expects
  `/projects$`; add a test that clicks **Skills** and expects `/#skills$` with the panel closed and
  `#skills` in the viewport. Footer loop targets become
  `[['Skills', '/#skills'], ['Projects', '/projects'], ['Experience', '/#experience'], ['Contact', '/#contact']]`
  with a URL assertion per target. The focus test clicks **Projects** (cross-page) instead of Skills.
- `i18n.spec.ts`: add

  ```ts
  test('anchor navigation keeps the Spanish URL', async ({ page }) => {
    await page.goto('/es/projects')
    await page.locator('header').getByRole('link', { name: /^habilidades$/i }).click()
    await expect(page).toHaveURL(/\/es#skills$/)
    await expect(page.locator('html')).toHaveAttribute('lang', 'es')
    await expect(page.locator('#skills')).toBeInViewport()
  })
  ```

- `history.spec.ts`: the second test navigates to **Projects** (`/projects$`) instead of Skills.
- `hydration.spec.ts` and `motion.spec.ts`: route lists become `['/', '/projects', '/projects/dark-forest']`.
- `seo.spec.ts`: replace `/skills` and `/experience` fixtures with `/projects` or `/` as noted in
  Task 3's checklist below.

Run the suite: `pnpm build && pnpm exec playwright test` — expect failures on the removed routes, the
anchor links and the `/es` hash.

- [ ] **Step 2: Delete the routes and views**

Remove the `skills`, `experience` and `contact` records from `src/router/routes.ts` (including their
aliases) and delete the three view files. Keep `home`, `projects`, `project`, `not-found`.

- [ ] **Step 3: Fix the locale guard for hash targets**

In `src/main.ts`, the guard currently cancels when the rewritten path equals the current path, which is
true for every anchor on `/es`. Change the last two lines to:

```ts
if (expected === from.path && to.hash === from.hash) return false
return { path: expected, hash: to.hash, query: to.query }
```

- [ ] **Step 4: Rewire navigation and CTAs**

`src/router/nav.ts`: the four anchor entries become `{ name: 'home', hash: '#<key>' }`; Projects stays
`{ name: 'projects' }`. `isNavItemCurrent`:

```ts
if (route.name === 'home' && activeSection === key) return true
```

before the existing project-detail rule. Hero and About CTAs that target `{ name: 'contact' }` become
`{ name: 'home', hash: '#contact' }`.

- [ ] **Step 5: Update prerender paths**

`src/main.ts`: `STATIC_PATHS = ['/', '/projects', '/404']`. `includedRoutes` keeps the project slugs.

- [ ] **Step 6: Remove the temporary heading prop**

`SkillsSection`, `ExperienceSection`, `ContactSection`: delete the `level` prop added in Task 1 and pass
`:level="2"` directly (the only remaining use is the home page), and drop `:level="2"` from `HomeView` for
those three.

- [ ] **Step 7: Run the gate**

Run: `pnpm lint:check && pnpm build && pnpm test:e2e`.
Expected: green; `sitemap: 14 urls`, `14 og cards`.

Teeth-check the locale fix: restore `if (expected === from.path) return false` and confirm the new
Spanish anchor test fails, then put the fix back.

- [ ] **Step 8: Commit**

```bash
git add src/router src/main.ts src/components src/views e2e
git commit -m "feat(routes): fold skills, experience and contact into the home page"
```

---

### Task 3: Update the written record and verify the URL set

**Files:**
- Modify: `AGENTS.md`, `docs/design/style-guide.md`, `docs/superpowers/README.md`

- [ ] **Step 1: `AGENTS.md`**

Routing bullet: `/`, `/projects`, `/projects/:slug`, 404 — with home holding hero, about, skills,
projects (preview), experience and contact. Remove the deleted routes from the route list and the
"every other route is `meta: { deck: false }`" wording that no longer has four examples.

- [ ] **Step 2: `docs/design/style-guide.md`**

Update the navigation pattern: four in-page anchors plus one route, the active-section rule, and why the
accent is not used for the current item (D6 in the design spec).

- [ ] **Step 3: `docs/superpowers/README.md`**

Update the "Where the project stands" routing row to the new route set, and note in "Known gaps" that the
site is a one-page portfolio with project detail pages. Do not move plan rows yet — archiving happens in
the merging commit.

- [ ] **Step 4: Verify the URL set**

Run: `pnpm build`
Expected output includes `sitemap: 14 urls` and `14 og cards`.

```bash
find dist -name '*.html' | wc -l        # 16 (14 routes + 2 × 404)
find dist/og -name '*.png' | wc -l      # 14
ls dist/skills.html dist/experience.html dist/contact.html 2>&1  # all "No such file"
grep -c '<loc>' dist/sitemap.xml        # 14
```

- [ ] **Step 5: Final gate**

Run: `pnpm lint:check && pnpm build && pnpm test:e2e`.
Report the real pass/skip counts.

- [ ] **Step 6: Commit**

```bash
git add AGENTS.md docs/design/style-guide.md docs/superpowers/README.md
git commit -m "docs: record the one-page composition"
```

---

## Verification table

| Task | Proves |
|---|---|
| 1 | Six sections on `/` and `/es`, one `h1`, Projects capped at 3, one reveal owner |
| 2 | Removed URLs 404; anchors scroll; `/es` anchors keep the language; nav current state |
| 3 | Docs match the routes; 14 URLs, 14 cards, no stale HTML |

Final run before hand-off: `pnpm lint:check && pnpm build && pnpm test:e2e`.
