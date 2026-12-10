# Native Scroll Navigation & Routing Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the wheel-hijacking slide stage with native document scroll + CSS scroll-snap + GSAP ScrollTrigger reveals for a two-section deck, and give Skills, Projects, Experience and Contact real routes with a project-detail page.

**Architecture:** A `vue-router` history router shell (`AppLayout`: sticky header → `<main>` → `RouterView` → footer) replaces the single `HomeView` deck. `/` keeps two poster sections in normal flow with root-level `scroll-snap-type: y proximity` toggled by a class on `<html>`; every other section becomes a route rendered from a route-level dynamic import. All page scrolling is the document's own — no component intercepts `wheel`/`touchmove`.

**Tech Stack:** Vue 3.5 `<script setup>`, Vite 8, TypeScript 6 (strict), Tailwind CSS v4, GSAP 3 + ScrollTrigger plugin, vue-router 4, vue-i18n 11, pnpm 11.22.0, Node 24.

**Spec:** `docs/superpowers/archive/specs/native-scroll-nav-and-routing.md` — read it first; decisions D1–D14 are referenced by number below.

## Global Constraints

- pnpm only. `pnpm build` (`vue-tsc -b && vite build`) is the real gate; also run `pnpm lint:check`.
- `@/` alias for every src import. No relative imports across directories.
- Strict TS with `noUnusedLocals`/`noUnusedParameters`/`verbatimModuleSyntax`: type-only imports need `import type`; delete imports you no longer use.
- `MessageSchema = typeof en` — **every i18n key change must be made in both `src/i18n/locales/en.json` and `es.json`, structurally identical**, or the build fails.
- Never hardcode accent colors; use `bg-accent` / `text-accent` / `border-accent` (bound via `@theme inline`).
- Do **not** touch the init order in `src/main.ts` (theme/accent/locale before `app.mount()`) — it prevents FOUC.
- `scroll-snap-type: y proximity` only. Never `mandatory`. Never `scroll-behavior: smooth` on `html`.
- No `wheel`, `touchmove` or `touchstart` handler may call `preventDefault` on a scroll path anywhere in `src/`.
- Global tokens to introduce verbatim: `--header-h: 4rem`, `5rem` at `min-width: 640px`.

## Verification strategy (read before Task 1)

This repo has **no test runner and no CI** (AGENTS.md). Do not add one; it is out of scope. Every task's verification is:

1. `pnpm lint:check` then `pnpm build` → both exit 0.
2. The task's own "manual check" list, run against `pnpm dev` (port 5173).
3. One commit per task.

When a step says "manual check", it means: open the listed URLs, confirm the listed observable behaviour, and note anything that fails before committing.

## Review Focus

These are the failure modes the spec implies but no task's automated gate covers. Each is pinned to the task that owns the code.

1. **Hard refresh on a deep link** — `GET /projects/alpha` on the deployed host must render the detail page, not a 404 from the edge (Task 9, `vercel.json`).
2. **Unknown slug** — `/projects/nope` must render the 404 view (keeping the URL) with a working `Back to home`, not a blank page or a broken detail (Task 6).
3. **`prefers-reduced-motion: reduce`** — every section's content is visible immediately, no snap-induced jump, no hidden-then-revealed flash (Tasks 2 and 3).
4. **Mobile without hover** — the site is navigable at 360 px, no horizontal overflow, snap is off below 768 px (D3), and a section taller than the viewport can always be scrolled out of (Tasks 3, 5, 8).
5. **Locale toggle on a detail page** — stays on the same route, swaps copy including the `role` label, and neither scroll position nor reveals break (Tasks 2, 6).
6. **Back button after visiting a detail page** — returns to `/projects` at the previous scroll offset (Task 9).
7. **Reaching the end of the deck** — at the bottom of `/` there is a visible way forward (About CTAs and the footer nav row), not a dead end on a phone (Task 3).

---

## File Map

**Create**

| Path | Responsibility |
|---|---|
| `src/router/index.ts` | router instance and `scrollBehavior` |
| `src/router/routes.ts` | the `RouteRecordRaw[]` array (kept separate so the router stays thin) |
| `src/components/layout/AppLayout.vue` | sticky header, `<main id="main">`, `RouterView`, footer, providers |
| `src/components/layout/MobileNav.vue` | `< md` disclosure nav |
| `src/components/projects/ProjectCard.vue` | one project card |
| `src/components/projects/ProjectGrid.vue` | responsive grid of `ProjectCard`s |
| `src/composables/useScrollReveal.ts` | ScrollTrigger.batch reveal primitive |
| `src/composables/useScrollProgress.ts` | document scroll progress `0..1` |
| `src/composables/useActiveSection.ts` | IntersectionObserver active section id |
| `src/composables/useDeckSnap.ts` | toggles `is-deck` on `<html>` |
| `src/views/SkillsView.vue` | `/skills` |
| `src/views/ProjectsView.vue` | `/projects` |
| `src/views/ProjectDetailView.vue` | `/projects/:slug` |
| `src/views/ExperienceView.vue` | `/experience` |
| `src/views/ContactView.vue` | `/contact` |
| `src/views/NotFoundView.vue` | `/:pathMatch(.*)*` |
| `vercel.json` | SPA fallback rewrite |

**Modify**

`src/main.ts`, `src/App.vue`, `src/views/HomeView.vue`, `src/components/layout/AppHeader.vue`,
`src/components/layout/AppFooter.vue`, `src/components/ui/GradientButton.vue`, `src/style.css`,
`src/data/projects.ts`, `src/i18n/locales/en.json`, `src/i18n/locales/es.json`, `AGENTS.md`,
`package.json` (via pnpm).

**Move + rename** (Task 5): `src/components/slides/SlideAbout.vue` → `src/components/sections/AboutSection.vue`,
and the same for `SlideSkills`, `SlideExperience`, `SlideContact`. `SlideHero` → `HeroSection` in Task 3.
`SlideProjects.vue` is replaced by `src/components/projects/*` in Task 6.

**Delete**

`src/composables/useSlideNavigation.ts`, `src/composables/useEntryTimeline.ts`,
`src/composables/useGsapReveal.ts`, `src/composables/useNavigation.ts`,
`src/components/layout/SlideStage.vue`, `src/components/layout/SlideStage.types.ts`.

---

## Interfaces

Signatures later tasks depend on. Implement these exactly.

```ts
// src/composables/useScrollReveal.ts
export interface UseScrollRevealOptions {
  selector?: string   // default '[data-reveal]'
  y?: number          // default 32
  duration?: number   // default 0.8
  stagger?: number    // default 0.08
  start?: string      // default 'top 85%'
}
export function useScrollReveal(
  root: Ref<HTMLElement | null>,
  options?: UseScrollRevealOptions,
): void

// src/composables/useScrollProgress.ts
export function useScrollProgress(): Readonly<Ref<number>> // 0..1, document scroll, rAF-throttled

// src/composables/useActiveSection.ts
export function useActiveSection(ids: readonly string[]): Readonly<Ref<string>> // '' until first hit

// src/composables/useDeckSnap.ts
export function useDeckSnap(enabled: Ref<boolean>): void // toggles documentElement class 'is-deck'

// src/data/projects.ts
export function getProject(slug: string): Project | undefined

// src/router/routes.ts
export const routes: RouteRecordRaw[]

// src/router/index.ts
export const router: Router
```

```ts
// src/types/index.ts  (changed)
export interface Project {
  slug: 'alpha' | 'neon-runner' | 'voxel-shooter' | 'pixel-art-tool' | 'terra-gen'
  stack: string[]          // was string
  year: number             // new
  cover: string
  links: { source: string; download?: string }
}
```

Project copy lives in the locale files, keyed by slug — never in `projects.ts`, so it is translated:

```jsonc
// src/i18n/locales/{en,es}.json — under "projects"
"back": "All projects",
"detail": { "year": "Year", "stack": "Stack", "highlights": "Highlights" },
"items": {
  "alpha": {
    "title": "...", "description": "...",
    "role": "...",             // NEW — translated job title
    "overview": ["...", "..."], // NEW — 2-3 paragraphs, scaffolded placeholder prose
    "highlights": ["..."]       // NEW — 3 items, scaffolded placeholder prose
  }
}
```

Every scaffolded block carries a `"// TODO: replace placeholder copy"` comment in `en.json` and the
same in `es.json`.

Route names (referenced by `RouterLink`/`push`): `home`, `skills`, `projects`, `project`,
`experience`, `contact`, `not-found`.

---

### Task 1: Router skeleton and 404 (no visual change)

**Files:**
- Create: `src/router/routes.ts`, `src/router/index.ts`, `src/views/NotFoundView.vue`
- Modify: `src/main.ts`, `src/App.vue`, `package.json` (via `pnpm add`)

**Interfaces:**
- Consumes: nothing.
- Produces: `routes: RouteRecordRaw[]` (only `home` and `not-found` at this stage), `router: Router`, route names as above.

- [ ] **Step 1: Install the router**

```bash
pnpm add vue-router@^4
```

Expected: `vue-router` appears in `dependencies`.

- [ ] **Step 2: Create `src/router/routes.ts` with the two routes**

```ts
import type { RouteRecordRaw } from 'vue-router'
import HomeView from '@/views/HomeView.vue'

export const routes: RouteRecordRaw[] = [
  { path: '/', name: 'home', component: HomeView, meta: { deck: true } },
  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: () => import('@/views/NotFoundView.vue'),
  },
]
```

- [ ] **Step 3: Create `src/router/index.ts`**

`scrollBehavior` implementation for this task: `savedPosition ?? { top: 0 }` only — hash handling arrives in Task 9.

```ts
import { createRouter, createWebHistory } from 'vue-router'
import { routes } from './routes'

export const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
  scrollBehavior(_to, _from, savedPosition) {
    return savedPosition ?? { top: 0 }
  },
})
```

- [ ] **Step 4: Create `src/views/NotFoundView.vue`**

Section wrapper `class="section-container flex min-h-[60vh] flex-col items-center justify-center gap-6 text-center"`, `useI18n()`, renders `t('notFound.title')` as a heading, `t('notFound.message')`, and a `RouterLink :to="{ name: 'home' }"` styled with the existing `GradientButton` (`variant="primary"`, `size="lg"`) showing `t('notFound.back')`.

- [ ] **Step 5: Wire the router in `src/main.ts`**

After `app.use(i18n)` add `app.use(router)`, imported from `@/router`. Leave lines 17–23 (the FOUC guard) exactly as they are, and `app.mount('#app')` stays last.

- [ ] **Step 6: `src/App.vue` renders the router**

```vue
<template>
  <RouterView />
  <CustomCursor />
</template>
```

Keep the existing `onMounted` analytics block untouched.

- [ ] **Step 7: Verify**

Run: `pnpm lint:check && pnpm build`
Expected: exit 0.

Manual check on `pnpm dev`:
- `/` renders exactly as before (deck still works).
- `/anything-else` renders the 404 view; "Back to home" returns to `/`.

- [ ] **Step 8: Commit**

```bash
git add package.json pnpm-lock.yaml src/router src/views/NotFoundView.vue src/main.ts src/App.vue
git commit -m "feat(router): add vue-router shell and 404 route"
```

---

### Task 2: Layout shell and the reveal primitive

Moves the header/footer out of `HomeView` and introduces `useScrollReveal`, `useScrollProgress` and a router-backed `jumpById`. The stage keeps running inside `HomeView`; only the header/footer entrance animation is re-expressed as a reveal.

**Files:**
- Create: `src/components/layout/AppLayout.vue`, `src/composables/useScrollReveal.ts`, `src/composables/useScrollProgress.ts`
- Modify: `src/App.vue`, `src/views/HomeView.vue`, `src/components/layout/AppHeader.vue`, `src/components/layout/AppFooter.vue`

**Interfaces:**
- Consumes: `router` from Task 1.
- Produces: `useScrollReveal(root, options?)`, `useScrollProgress(): Readonly<Ref<number>>`, and `AppLayout` (default export component used by `src/App.vue`). `AppLayout` provides `useNavigation()`'s `jumpById` — but note **`src/composables/useNavigation.ts` is deleted in Task 3**, so in this task `AppLayout` provides it via the existing `provideNavigation`.

- [ ] **Step 1: Write `src/composables/useScrollReveal.ts`**

Register the plugin once at module scope: `gsap.registerPlugin(ScrollTrigger)` (import `ScrollTrigger` from `'gsap/ScrollTrigger'`).

Behaviour to implement:
- `onMounted`: read `root.value`; if null, return. If `useReducedMotion().value` is true, do `gsap.set(targets, { clearProps: 'all' })` and return without creating any trigger.
- Otherwise `gsap.set(targets, { opacity: 0, y })` then `ScrollTrigger.batch(targets, { start, once: true, onEnter: (batch) => gsap.to(batch, { opacity: 1, y: 0, duration, ease: 'power2.out', stagger }) })`.
- Use `useGsap` from `@/composables/useGsap` with the root element as scope so every trigger and tween is reverted on unmount.
- `ScrollTrigger.refresh()` once after setup inside `nextTick`.
- Re-run setup on `watch(reducedMotion)` so toggling the OS preference never leaves content hidden.

- [ ] **Step 2: Write `src/composables/useScrollProgress.ts`**

```ts
export function useScrollProgress(): Readonly<Ref<number>>
```

Implementation: `ref(0)`; `update()` computes `window.scrollY / Math.max(1, document.documentElement.scrollHeight - window.innerHeight)` clamped to `0..1`; bind a passive `scroll` listener with `{ passive: true }`, throttled with `requestAnimationFrame` (store the id, cancel on unmount); call `update()` once on mount and once on `resize` (passive). Return `readonly(progress)`.

- [ ] **Step 3: Write `src/components/layout/AppLayout.vue`**

Structure:
`<div ref="layout" class="flex min-h-dvh flex-col">` → `<AppHeader />`, `<main id="main" tabindex="-1" class="flex-1">` containing `<RouterView />`, `<AppFooter :progress="progress" />`.

Note: header and footer get **no** `data-reveal` attribute. The reveal root here is the layout, which also contains `RouterView`; using the selector override keeps this reveal from double-triggering the `[data-reveal]` elements that each route owns.

Script: `useI18n()`; `const progress = useScrollProgress()`; `const mainEl = useTemplateRef<HTMLElement>('main')`; `const layoutEl = useTemplateRef<HTMLElement>('layout')`; `useScrollReveal(layoutEl, { selector: 'header, footer' })`; provide navigation:

```ts
provideNavigation({
  jumpById: (id: string) => {
    if (route.name === 'home') {
      document.getElementById(id)?.scrollIntoView({ block: 'start' })
      return
    }
    void router.push({ name: 'home', hash: `#${id}` })
  },
})
```

Add `watch(() => i18n.locale, () => nextTick(() => ScrollTrigger.refresh()))` so reveal positions survive text-length changes.

- [ ] **Step 4: Slim `src/App.vue`**

```vue
<template>
  <AppLayout />
  <CustomCursor />
</template>
```

Keep the analytics `onMounted` block.

- [ ] **Step 5: `src/views/HomeView.vue` loses header/footer**

Delete the `AppHeader`/`AppFooter` imports, their template nodes, the `headerRef`/`footerRef`/`headerEl`/`headerItemsEl`/`footerEl` computeds and the `useEntryTimeline` call. The root becomes `<div class="relative flex-1">` containing the skip link and `<main class="relative overflow-hidden">` with the stage. `useSlideNavigation` gets `enabled: ref(true)` (the entry-gating no longer exists; this whole component is replaced in Task 3).

- [ ] **Step 6: `src/components/layout/AppHeader.vue` — fix the duplicate template ref**

The nav (`ref="items"`) and the controls `<div ref="items">` both claim `items`, so `defineExpose({ items })` is ambiguous. Give the controls wrapper `ref="controls"`, expose `{ root, controls }`, and delete the now-unused `items` template ref. Also remove `void props` and keep `active: string` + `jump` emit as they are — they are replaced in Task 8.

- [ ] **Step 7: `src/components/layout/AppFooter.vue` — progress bar transition**

Change `transition-[width] duration-1000 ease-in-out` to `transition-[width] duration-150 ease-out` (a 1 s ease on a scroll-linked bar lags the scroll by a second and reads as broken). Keep the `progress: number` prop.

- [ ] **Step 8: Verify**

Run: `pnpm lint:check && pnpm build`
Expected: exit 0.

Manual check on `pnpm dev`:
- `/` renders header, deck, footer as before; header and footer fade in on load.
- Scrolling still animates slides (stage untouched).
- With OS "reduce motion" enabled, header and footer are visible immediately and no reveal runs.

- [ ] **Step 9: Commit**

```bash
git add src/composables/useScrollReveal.ts src/composables/useScrollProgress.ts src/components/layout src/views/HomeView.vue src/App.vue
git commit -m "refactor(layout): extract AppLayout and add scroll reveal primitive"
```

---

### Task 3: Native scroll deck — replaces the stage

The atomic switch. Splitting it would leave the app broken between commits: the moment `overflow: hidden` leaves `html`/`body`, the stage has nothing to scroll against.

**Files:**
- Create: `src/components/sections/HeroSection.vue` (moved from `src/components/slides/SlideHero.vue`), `src/composables/useDeckSnap.ts`
- Rewrite: `src/views/HomeView.vue`, relevant blocks of `src/style.css`
- Delete: `src/components/layout/SlideStage.vue`, `src/components/layout/SlideStage.types.ts`, `src/composables/useSlideNavigation.ts`, `src/composables/useEntryTimeline.ts`, `src/composables/useGsapReveal.ts`
- Modify: `src/components/ui/GradientButton.vue` (add a `to` prop), `AGENTS.md`

**Interfaces:**
- Consumes: `useScrollReveal` (Task 2).
- Produces: `useDeckSnap(enabled: Ref<boolean>): void`; `HeroSection.vue` and `AboutSection.vue` as plain sections (no `active` prop, no `data-slide-anim`).

- [ ] **Step 1: Delete the stage machinery**

```bash
git rm src/components/layout/SlideStage.vue src/components/layout/SlideStage.types.ts \
       src/composables/useSlideNavigation.ts src/composables/useEntryTimeline.ts \
       src/composables/useGsapReveal.ts
```

- [ ] **Step 2: `src/style.css` — document scroll and tokens**

Replace the `html, body, #app { height: 100% }` block and both `overflow: hidden` declarations with:

```css
:root { --header-h: 4rem; }
@media (min-width: 640px) { :root { --header-h: 5rem; } }

html { background-color: var(--catppuccin-color-base); color: var(--catppuccin-color-text); }
body { background-color: var(--catppuccin-color-base); color: var(--catppuccin-color-text); }
#app { min-height: 100dvh; display: flex; flex-direction: column; }
```

(keep the existing `body` font declarations).

Then delete `.stage`, `.slide-panel` + its media queries, `.slide-scroll`, `.slide-scroll > section`, and `.slide-scroll:has(> #hero)`. Add:

```css
/* Snap is desktop-only: About is taller than a phone viewport, and snapping a
   section that overflows is exactly the trap D3 forbids. */
@media (min-width: 768px) {
  html.is-deck {
    scroll-snap-type: y proximity;
    scroll-padding-top: var(--header-h);
    overscroll-behavior-y: contain;
  }
}
.deck-section {
  min-height: calc(100dvh - var(--header-h));
  scroll-margin-top: var(--header-h);
}
@media (min-width: 768px) {
  .deck-section { scroll-snap-align: start; display: flex; align-items: center; }
}
```

Keep `.section-container`. In the `prefers-reduced-motion` block, drop `overflow: auto` (the document already scrolls) and keep the animation/transition neutralisation.

- [ ] **Step 3: Write `src/composables/useDeckSnap.ts`**

```ts
export function useDeckSnap(enabled: Ref<boolean>): void
```

`watch(enabled, (v) => document.documentElement.classList.toggle('is-deck', v), { immediate: true, flush: 'sync' })`, and remove the class in `onBeforeUnmount`. `flush: 'sync'` matters: the class must be correct before the router's scroll reset runs.

- [ ] **Step 4: Move and rewrite Hero**

`git mv src/components/slides/SlideHero.vue src/components/sections/HeroSection.vue`, then:
- `<section id="hero" class="deck-section relative w-full">` (drop `h-full`, keep `relative`, `overflow-hidden` may stay).
- Rename every `data-slide-anim` to `data-reveal`; add `data-reveal` to the heading wrapper if not already covered.
- Replace `useNavigation()` + `jumpById('contact')` / `jumpById('projects')` with router targets. `GradientButton` renders a `<button>`, and `<a><button></button></a>` is invalid HTML, so **do not wrap it in `RouterLink`**. Instead add an optional prop `to?: RouteLocationRaw` to `src/components/ui/GradientButton.vue` and render `<RouterLink v-if="to" :to="to" :class="[...same classes]">` in place of the `<button>` (keep the existing `@click` passthrough via fallthrough attributes). Then the hero CTA becomes `<GradientButton variant="primary" size="lg" :to="{ name: 'contact' }">` and `<GradientButton variant="outline" size="lg" :to="{ name: 'projects' }">`.
- The bottom "Scroll" indicator is no longer a fake nudge: keep the arrow animation, change the label to `t('hero.scroll')` (already present).

- [ ] **Step 5: Move and rewrite About**

`git mv src/components/slides/SlideAbout.vue src/components/sections/AboutSection.vue`:
`<section id="about" class="deck-section w-full">`, `data-slide-anim` → `data-reveal`, remove the `active` prop and any `h-full`.

At the end of the section add the onward CTAs (D11b), so the deck does not dead-end:

```vue
<div class="mt-10 flex flex-wrap gap-3" data-reveal>
  <GradientButton variant="primary" :to="{ name: 'projects' }">{{ t('nav.items.projects') }}</GradientButton>
  <GradientButton variant="outline" :to="{ name: 'contact' }">{{ t('nav.items.contact') }}</GradientButton>
</div>
```

No new locale keys — `nav.items.*` already exists.

- [ ] **Step 6: Rewrite `src/views/HomeView.vue` as the deck**

```vue
<script setup lang="ts">
import { computed, useTemplateRef } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import HeroSection from '@/components/sections/HeroSection.vue'
import AboutSection from '@/components/sections/AboutSection.vue'
import { useScrollReveal } from '@/composables/useScrollReveal'
import { useDeckSnap } from '@/composables/useDeckSnap'

const { t } = useI18n()
const route = useRoute()
const deckEl = useTemplateRef<HTMLElement>('deck')

useDeckSnap(computed(() => route.meta.deck === true))
useScrollReveal(deckEl)
</script>

<template>
  <div ref="deck" class="w-full">
    <a href="#about" class="...">{{ t('nav.skipToContent') }}</a>
    <HeroSection />
    <AboutSection />
  </div>
</template>
```

No active-section tracking yet — `useActiveSection` is created in Task 7 and consumed by `AppLayout`, not by this view. Keep the skip link `href="#about"` as a real anchor (no `@click.prevent`).

- [ ] **Step 7: Verify**

Run: `pnpm lint:check && pnpm build`
Expected: exit 0, and `grep -rn "useSlideNavigation\|SlideStage\|useGsapReveal\|useEntryTimeline" src/` returns nothing.

Manual check on `pnpm dev`:
- `/` scrolls natively: visible scrollbar, Space/PageDown/arrow keys work, mouse wheel works with momentum.
- At ≥768 px, scrolling from Hero lands on About; snap does not fight you; neither section is clipped by the header.
- At 360×844 px, snap is inert (plain scrolling), About is fully scrollable, no horizontal overflow.
- The bottom of About offers Projects/Contact CTAs that navigate.
- Reduced motion: content visible, no reveals, snap still functional.
- Browser back after navigating away from `/` does not resurface the old slide state.

- [ ] **Step 8: Update `AGENTS.md`**

Replace the "Slide system" and "Ambient motion" bullets: the deck is now `HomeView` + `sections/*Section.vue` with native scroll-snap and `useScrollReveal`; `useSlideNavigation`, `SlideStage` and `useEntryTimeline` no longer exist. Point at `src/router/routes.ts` as the place to add a route.

- [ ] **Step 9: Commit**

```bash
git add -A
git commit -m "feat(nav): replace slide stage with native scroll-snap deck"
```

---

### Task 4: Skills, Experience and Contact pages

**Files:**
- Move: `src/components/slides/SlideSkills.vue` → `src/components/sections/SkillsSection.vue`; same for `SlideExperience` → `ExperienceSection.vue`, `SlideContact` → `ContactSection.vue`
- Create: `src/views/SkillsView.vue`, `src/views/ExperienceView.vue`, `src/views/ContactView.vue`
- Modify: `src/router/routes.ts`

**Interfaces:**
- Consumes: `useScrollReveal`.
- Produces: route names `skills`, `experience`, `contact`; section components with no props.

- [ ] **Step 1: Move and normalise the three sections**

For each: `git mv` into `src/components/sections/`, rename to `<Name>Section.vue`, replace `data-slide-anim` with `data-reveal`, drop the `active` prop / `props` usage. Page rhythm follows D11c:

- `SkillsSection` / `ExperienceSection` → `<section id="skills" class="w-full py-16 sm:py-24">`, drop `h-full` and `items-center` (content pages are top-aligned).
- `ContactSection` → keep the poster treatment: `<section id="contact" class="flex min-h-[calc(100dvh-var(--header-h))] w-full items-center py-16">` (short page, must not look stranded at the top).

Keep `section-container` inside all three.

- [ ] **Step 2: Create the three views**

Same shape for each — `SkillsView.vue`:

```vue
<script setup lang="ts">
import { useTemplateRef } from 'vue'
import SkillsSection from '@/components/sections/SkillsSection.vue'
import { useScrollReveal } from '@/composables/useScrollReveal'

const root = useTemplateRef<HTMLElement>('root')
useScrollReveal(root)
</script>

<template>
  <div ref="root">
    <SkillsSection />
  </div>
</template>
```

`ExperienceView.vue` and `ContactView.vue` are identical with their own section component.

- [ ] **Step 3: Register the routes**

Add to `src/router/routes.ts`, inside the array, before the catch-all, all with `meta: { deck: false }` and route-level dynamic imports:

```ts
{ path: '/skills', name: 'skills', component: () => import('@/views/SkillsView.vue') },
{ path: '/experience', name: 'experience', component: () => import('@/views/ExperienceView.vue') },
{ path: '/contact', name: 'contact', component: () => import('@/views/ContactView.vue') },
```

- [ ] **Step 4: Verify**

Run: `pnpm lint:check && pnpm build`
Expected: exit 0.

Manual check on `pnpm dev`:
- `/skills`, `/experience`, `/contact` each render, scroll normally, reveal their content.
- `/` has no snap leakage onto these pages (no scroll snapping/jumping while scrolling a long page).
- Reduced motion: all three render fully without animation.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat(pages): add skills, experience and contact routes"
```

---

### Task 5: `/projects` page with a real grid

**Files:**
- Create: `src/components/projects/ProjectCard.vue`, `src/components/projects/ProjectGrid.vue`, `src/views/ProjectsView.vue`
- Delete: `src/components/slides/SlideProjects.vue`, `src/composables/useNavigation.ts`
- Modify: `src/router/routes.ts`, `src/components/layout/AppLayout.vue` (drop the `provideNavigation` call)

**Interfaces:**
- Consumes: `projects` from `@/data/projects`.
- Produces: `ProjectCard` with props `{ project: Project }`; `ProjectGrid` with no props; route name `projects`.

- [ ] **Step 1: Create `ProjectCard.vue`**

Props `{ project: Project }`. Markup mirrors the existing card styling (`border-ctp-surface1 bg-ctp-mantle/40 hover:border-accent rounded-2xl border`, cover in `bg-ctp-crust` with `aspect-video` and `object-cover`, `loading="lazy" decoding="async"`), with:
- `<RouterLink :to="{ name: 'project', params: { slug: project.slug } }" class="text-ctp-text hover:text-accent text-lg font-semibold">` around `t('projects.items.' + project.slug + '.title')`. The card itself is **not** a link — the external Source/Download anchors are siblings inside the same `<article>`, and nesting anchors is invalid.
- Description via `t('projects.items.' + project.slug + '.description')`, `line-clamp-2`.
- The external links reuse the current classes and SVGs from `SlideProjects.vue` lines 178–223.

- [ ] **Step 2: Create `ProjectGrid.vue`**

`<div class="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">` with `v-for="p in projects"`, `<ProjectCard :project="p" data-reveal />`. No props, no wheel listener, no pager.

- [ ] **Step 3: Create `ProjectsView.vue`**

`<div ref="root">` → `<SectionHeading>{{ t('projects.heading') }}</SectionHeading>` + `<ProjectGrid />`, wrapped in `<section class="w-full py-16 sm:py-24"><div class="section-container">`, `useScrollReveal(root)`.

- [ ] **Step 4: Register the route and delete the old slide**

```ts
{ path: '/projects', name: 'projects', component: () => import('@/views/ProjectsView.vue') },
```

`git rm src/components/slides/SlideProjects.vue`. Confirm `grep -rn "SlideProjects" src/` is empty and
that `src/components/slides/` no longer exists.

`SlideProjects.vue` was the last consumer of `useNavigation()`. Delete `src/composables/useNavigation.ts`, remove the `provideNavigation({...})` block and its import from `src/components/layout/AppLayout.vue`, and confirm `grep -rn "useNavigation\|provideNavigation\|jumpById" src/` is empty. `AppLayout` no longer needs the navigation provider at all — every jump is now a `RouterLink` or a hash link.

- [ ] **Step 5: Verify**

Run: `pnpm lint:check && pnpm build`
Expected: exit 0.

Manual check on `pnpm dev`:
- `/projects` shows 5 cards in 1 column (360 px), 2 (768 px), 3 (1280 px).
- No wheel hijacking: scrolling the page is unaffected by the cursor being over a card.
- Card titles navigate to `/projects/<slug>` (they will 404 until Task 6 — acceptable, note it).
- External Source links open in a new tab and do not navigate the app.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat(projects): list projects in a grid with detail links"
```

---

### Task 6: Project detail page

**Files:**
- Modify: `src/types/index.ts`, `src/data/projects.ts`, `src/i18n/locales/en.json`, `src/i18n/locales/es.json`, `src/router/routes.ts`
- Create: `src/views/ProjectDetailView.vue`

**Interfaces:**
- Consumes: `getProject`, `Project`.
- Produces: `getProject(slug: string): Project | undefined`; route name `project` with param `slug`.

- [ ] **Step 1: Extend the `Project` type**

Apply the interface given in **Interfaces** above: `stack: string[]` and `year: number`. **Do not** add `role` here — the job title is translated and lives in the locale files (D11).

- [ ] **Step 2: Extend `src/data/projects.ts`**

Add `year` and array `stack` per project: `alpha` → `year: 2025`, `stack: ['Unity', 'C#']`; `neon-runner` → `2025`, `['Unreal Engine 5', 'Blueprints', 'C++']`; `voxel-shooter` → `2024`, `['Unity', 'C#', 'Compute Shaders']`; `pixel-art-tool` → `2024`, `['Vue 3', 'TypeScript', 'Canvas API']`; `terra-gen` → `2023`, `['Godot', 'GDScript', 'FastNoise']`. Keep `cover` and `links`. Append:

```ts
export function getProject(slug: string): Project | undefined {
  return projects.find((p) => p.slug === slug)
}
```

- [ ] **Step 3: Add the i18n keys to BOTH locale files**

Under `projects`, add `"back": "All projects"` (`"Todos los proyectos"` in `es`) and:

```json
"detail": {
  "year": "Year",
  "stack": "Stack",
  "highlights": "Highlights"
}
```

Spanish: `"Año"`, `"Stack"`, `"Highlights"`.

Per slug — in **both** files — add `"role"`, `"overview": [ ... ]` (2–3 short paragraphs) and
`"highlights": [ ... ]` (3 items). Roles: `alpha` "Gameplay Programmer" / "Programador de gameplay";
`neon-runner` "Gameplay Programmer" / "Programador de gameplay"; `voxel-shooter` "Engine & Gameplay
Programmer" / "Programador de motor y gameplay"; `pixel-art-tool` "Frontend Developer" /
"Desarrollador frontend"; `terra-gen` "Tools Programmer" / "Programador de herramientas".

The prose is **scaffolded placeholder copy**, staying close to the existing one-line descriptions and
asserting no metrics, awards or employers. Put `"// TODO: replace placeholder copy"` as the first
line inside each scaffolded block in both files so it is trivial to find and rewrite. Remove the
now-unused `"projects.play"` key from both files.

- [ ] **Step 4: Create `src/views/ProjectDetailView.vue`**

Script: `useRoute()`, `const project = computed(() => { const s = route.params.slug; return typeof s === 'string' ? getProject(s) : undefined })`, `useI18n()`, `useScrollReveal(root)`.

Template: `<NotFoundView v-if="!project" />` first, then `<template v-else>` containing a
`<section class="w-full py-16 sm:py-24"><div class="section-container">` with:
- `<RouterLink :to="{ name: 'projects' }">{{ t('projects.back') }}</RouterLink>` at the top.
- `<h1>` with `t('projects.items.' + project.slug + '.title')`, `data-reveal`.
- A meta row of `year` (`projects.detail.year`) and `role` (`t('projects.items.' + project.slug + '.role')`), plus `project.stack` rendered as chips using the existing `TagChip` component.
- Cover image: `aspect-video`, `loading="lazy"`, `decoding="async"`.
- `t('projects.items.' + project.slug + '.overview')` paragraphs, each `data-reveal`.
- A `highlights` list under `t('projects.detail.highlights')`.
- The same Source/Download anchors as `ProjectCard`.

If vue-tsc does not narrow `project` inside the `v-else` branch, extract the markup into
`src/components/projects/ProjectArticle.vue` taking a required `project: Project` prop and render
`<ProjectArticle v-if="project" :project="project" />`.

- [ ] **Step 5: Register the route (no guard)**

```ts
{ path: '/projects/:slug', name: 'project', component: () => import('@/views/ProjectDetailView.vue') },
```

No `beforeEnter` and no redirect: an unknown slug renders `NotFoundView` **in place, keeping the URL**
(D11). Import `NotFoundView` into `ProjectDetailView.vue` (it is already a dynamic route component, so
a static import of the view is fine). Declaration order matters: `/projects` **before**
`/projects/:slug`, both before the catch-all. Do not import `@/data/projects` into the route table.

- [ ] **Step 6: Verify**

Run: `pnpm lint:check && pnpm build`
Expected: exit 0.

Manual check on `pnpm dev`:
- `/projects/alpha` renders title, year, role, stack chips, cover, overview and highlights.
- `/projects/does-not-exist` renders the 404 view while the address bar still reads `/projects/does-not-exist`; "Back to home" works.
- Toggle the locale on a detail page: URL stays `/projects/alpha`, copy swaps to Spanish including the role label, no console error, scroll position survives.
- `grep -n "TODO: replace placeholder copy" src/i18n/locales/*.json` lists every scaffolded block in both files.

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat(projects): add project detail route with scaffolded content"
```

---

### Task 7: Active nav state (`useActiveSection`)

**Files:**
- Create: `src/composables/useActiveSection.ts`
- Modify: `src/components/layout/AppLayout.vue` (call it and pass the result down)

**Interfaces:**
- Produces: `useActiveSection(ids: readonly string[]): Readonly<Ref<string>>`.

- [ ] **Step 1: Write the composable**

`onMounted`: create `new IntersectionObserver` with `{ rootMargin: '-45% 0px -45% 0px', threshold: 0 }`; observe `document.getElementById(id)` for each id that exists; callback sets `current.value` to the id of the entry with the largest `intersectionRatio` among the `isIntersecting` entries. Disconnect in `onBeforeUnmount`. Return `readonly(current)` where `current = ref('')`.

- [ ] **Step 2: Call it in `AppLayout`**

```ts
const activeSection = useActiveSection(['hero', 'about'])
```

Pass it down in Task 8 as `:active-section="activeSection"`. It has no user-visible effect until the header consumes it.

- [ ] **Step 3: Verify**

Run: `pnpm lint:check && pnpm build`
Expected: exit 0. Load `/` and scroll: no console errors, no change in look.

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat(nav): track the active deck section with IntersectionObserver"
```

---

### Task 8: Header navigation, active state and mobile menu

**Files:**
- Modify: `src/components/layout/AppHeader.vue`, `src/components/layout/AppLayout.vue`
- Create: `src/components/layout/MobileNav.vue`
- Modify: `src/i18n/locales/en.json`, `src/i18n/locales/es.json`

**Interfaces:**
- Consumes: `useActiveSection` via `AppLayout`, `useRoute()`.
- Produces: `MobileNav.vue` with no props.

- [ ] **Step 1: Add the i18n keys (both files)**

`nav.menu`: `"Menu"` / `"Menú"`; `nav.close`: `"Close menu"` / `"Cerrar menú"`. Remove the now-dead `nav.stageAria`, `nav.next`, `nav.prev`, and `progress.slide` from both files.

- [ ] **Step 2: Rewrite the header nav as `RouterLink`s**

Delete the `active: string` prop and the `jump` emit. Nav items:

```ts
const sections = [
  { to: { name: 'home', hash: '#about' }, key: 'about' },
  { to: { name: 'skills' }, key: 'skills' },
  { to: { name: 'projects' }, key: 'projects' },
  { to: { name: 'experience' }, key: 'experience' },
  { to: { name: 'contact' }, key: 'contact' },
] as const
```

Render `<RouterLink v-for="s in sections" :to="s.to" :class="isCurrent(s.key) ? 'text-accent' : 'text-ctp-subtext1'" :aria-current="isCurrent(s.key) ? 'page' : undefined">{{ t('nav.items.' + s.key) }}</RouterLink>`. Ignore vue-router's own `router-link-active` classes — `aria-current` plus `:class` is the single source of the highlight.

`isCurrent(key)`: `true` when `route.name === key`, or when `key === 'about'` and `route.name === 'home'` and `activeSection.value === 'about'` (prop passed from `AppLayout`), or when `key === 'projects'` and `route.name === 'project'` (a detail page keeps Projects lit).

Keep the `nav button::after` underline CSS, retargeted to `nav a::after` / `nav a[aria-current="page"]::after`.

- [ ] **Step 3: Create `MobileNav.vue`**

A `<button type="button" :aria-expanded="open" aria-controls="mobile-nav" :aria-label="t('nav.menu')">` with three bars (two bars forming an X when open, CSS-only), then a panel `<div v-show="open" id="mobile-nav" class="md:hidden">` listing the same five `<RouterLink>`s as full-width rows plus `<LocaleSwitcher />`, `<ThemeToggle />`, `<AccentPicker />`. Behaviour: `watch(() => route.fullPath, () => (open.value = false))`; `keydown` listener on the panel closing on `Escape`; panel closes on any link click. No focus trap (non-modal panel).

- [ ] **Step 4: Compose in `AppHeader.vue`**

Layout, exactly three slots:

1. Brand `RouterLink :to="{ name: 'home' }"` (drop `href="#hero"`/`@click.prevent`).
2. `<nav class="hidden items-center gap-1 md:flex">` — the existing nav row, unchanged container.
3. Controls `<div class="hidden items-center gap-2 md:flex">` wrapping `LocaleSwitcher`/`ThemeToggle`/`AccentPicker`, then `<MobileNav class="md:hidden" />`.

Below `md` that resolves to `brand | hamburger`, with the three controls moving inside the panel (D13) — three icon buttons plus a hamburger beside the logo does not fit 360 px.

Delete every `data-entry-item` attribute (the header now reveals as a whole from `AppLayout`), and remove the `root`/`controls` template refs and `defineExpose` — after this task nothing reads them (the entry timeline that used them is gone since Task 3).

- [ ] **Step 5: Make the header sticky and opaque**

On the `<header>` element: `sticky top-0 z-[100]` plus the height. Use `style="height: var(--header-h)"` — it is deterministic and avoids relying on Tailwind v4 arbitrary-property syntax resolving a custom property. Add `border-ctp-surface0/60 bg-ctp-base/85 border-b backdrop-blur-md`.

`AppLayout` passes `:active-section="activeSection"` from `useActiveSection(['hero', 'about'])`; declare the prop as `activeSection?: string`.

- [ ] **Step 6: Add the footer nav row**

In `AppFooter.vue` (D11b), beside the copyright and progress bar, add a compact `<nav aria-label="Footer">` with `RouterLink`s to About (`{ name: 'home', hash: '#about' }`), Skills, Projects, Experience and Contact, labelled with the existing `nav.items.*` keys. Styling: `text-ctp-subtext0 hover:text-accent text-xs` row, `hidden sm:flex` (the mobile menu already covers this; the footer row is for wide screens where the progress bar has room). No new locale keys.

- [ ] **Step 7: Verify**

Run: `pnpm lint:check && pnpm build`
Expected: exit 0.

Manual check on `pnpm dev`:
- `/about`-style link (`Home #about`) scrolls to the About section on `/`.
- From `/projects/alpha`, the Projects nav item is highlighted.
- At 360 px the header shows only brand + hamburger; the panel contains the five links **and** the locale/theme/accent controls, opens, navigates, closes on link click, and closes on `Escape`. No horizontal overflow.
- At ≥768 px the controls are back in the header and the panel is not rendered.
- Header stays visible while scrolling a long page and does not overlap section content.
- Footer nav row is visible at ≥640 px and links navigate.

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "feat(nav): router links, active state, mobile menu and footer nav"
```

---

### Task 9: Scroll behaviour, focus management, SPA fallback

**Files:**
- Modify: `src/router/index.ts`, `src/components/layout/AppLayout.vue`, `src/views/HomeView.vue`
- Create: `vercel.json`
- Modify: `AGENTS.md`

**Interfaces:**
- Consumes: everything above.
- Produces: final `scrollBehavior`; no new exports.

- [ ] **Step 1: Final `scrollBehavior`**

```ts
scrollBehavior(to, _from, savedPosition) {
  if (savedPosition) return savedPosition
  if (to.hash) {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    return { el: to.hash, top: 64, behavior: reduce ? 'auto' : 'smooth' }
  }
  return { top: 0 }
}
```

`top: 64` is `--header-h` at the small breakpoint; hash targets on `/` are deck sections that already carry `scroll-snap-align`, so a small constant offset is correct here.

- [ ] **Step 2: Confirm the skip link is a real anchor**

In `HomeView.vue` the skip link uses `href="#about"` (Task 3). Confirm no `@click.prevent` remains, and that `scroll-margin-top: var(--header-h)` is present on `.deck-section` (added in Task 3) so the anchor lands below the sticky header.

- [ ] **Step 3: Focus the new page on client-side navigation**

In `AppLayout.vue`:

```ts
watch(() => route.fullPath, () => {
  void nextTick(() => mainEl.value?.focus({ preventScroll: true }))
})
```

`<main id="main" tabindex="-1" class="flex-1 outline-none">`. A non-immediate watcher does not fire on the initial load, so focus is only moved on real client-side navigations.

- [ ] **Step 4: Create `vercel.json`**

```json
{
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
}
```

- [ ] **Step 5: Update `AGENTS.md`**

Add a "Routing" bullet: route table lives in `src/router/routes.ts`; anything not marked `meta: { deck: true }` scrolls as a normal page; the SPA fallback is `vercel.json`. Keep the FOUC-guard and i18n-parity bullets intact.

- [ ] **Step 6: Verify**

Run: `pnpm lint:check && pnpm build && pnpm preview`
Expected: exit 0.

Manual check on `pnpm preview`:
- `/projects/alpha` hard refresh renders (works natively in `vite preview`; the rewrite is what makes it work on Vercel).
- Navigate to a detail page, press Back: lands on `/projects` at the previous scroll offset.
- Navigate between routes: focus lands on `<main>`; Tab from there reaches content.
- `/` then `#about` link scrolls to About below the sticky header.

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat(router): scroll behaviour, focus management and SPA fallback"
```

---

### Task 10: Polish pass

**Files:**
- Modify: `src/components/ui/CustomCursor.vue`, `src/components/projects/ProjectCard.vue`, `src/views/ProjectDetailView.vue`, `index.html`, `src/style.css`

- [ ] **Step 1: `CustomCursor` — desktop only**

Import `useMediaQuery` from `@vueuse/core`, `const fine = useMediaQuery('(hover: hover) and (pointer: fine)')`, and render nothing (`v-if="fine"`) when false. Keep the existing `cursor: none` CSS (already gated on the same query).

- [ ] **Step 2: Image hygiene**

Every `<img>` for covers: `loading="lazy"`, `decoding="async"`, and a fixed aspect ratio container (`aspect-video`) so the layout does not shift. Add `width`/`height` only if intrinsic dimensions are known; otherwise the aspect-ratio container is the CLS guard.

- [ ] **Step 3: Remove leftovers**

`grep -rn "data-slide-anim\|data-slide-decor\|will-change" src/` — remove any remaining slide-era attribute in `src/components/sections/`, and confirm no component sets a blanket `will-change` on a full-screen element. Separately confirm no scroll handler calls `preventDefault`: `grep -rn "preventDefault" src/` should only show form/link cases, never `wheel`/`touch`.

- [ ] **Step 4: `index.html`**

`<html lang="es">` conflicts with the default locale (`en`). Set it to `en`; `useLocale` overwrites it at runtime anyway.

- [ ] **Step 5: Verify**

Run: `pnpm lint:check && pnpm build`
Expected: exit 0.

Manual check on `pnpm dev` at 360 px: no custom-cursor artefacts (no `cursor: none` on touch), no horizontal scrollbar on any route, cover images keep their box before loading.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "chore(polish): desktop-only cursor, image hygiene and cleanup"
```

---

## Out of scope (Phase 2 — write a separate plan)

`vite-ssg` prerender, `@unhead/vue` per-route title/description/OG images, sitemap, and the
`/en/…` `/es/…` locale-prefix decision from the spec. Do not start it in this plan; the deck and
routes must be stable first.
