# Native Scroll Navigation & Routing — Design

**Status:** approved in conversation (mechanics + deck contents confirmed by the user)
**Date:** 2026-12-08
**Repo:** `ddreamm7-portfolio`
**Plan:** `docs/plans/2026-12-08-native-scroll-nav-and-routing-plan.md`

## Intent

The site's identity is "one screen at a time, content arrives with motion". That identity stays.
The *mechanic* behind it does not: today a hand-rolled stage intercepts wheel/touch and blocks
native scrolling, which is the root cause of every complaint — sluggish feel, no scrollbar, no
back button, no deep links, dead vertical swipes on mobile, and content cramped into a one-screen
budget per section.

Replace the intercepting stage with **native document scroll + CSS scroll-snap + GSAP
ScrollTrigger reveals**, shrink the "deck" to the two poster sections, and give every piece of
content a real route.

The framework does not change. Next.js was considered and rejected: this project has no server
data, and every benefit attributed to Next here (fast first paint, link previews, image
optimization) comes from prerendering and metadata, not from React. Prerendering is Phase 2.

## Goals

1. Navigation is native: momentum, scrollbar, Space/arrows/PageUp/PageDown/Home/End, browser
   back/forward, anchor links, deep links — all for free, no JS required to move.
2. The deck identity is preserved for the two sections that carry it (Hero, About).
3. Every section is linkable: `/skills`, `/projects`, `/projects/:slug`, `/experience`,
   `/contact`, plus a real 404.
4. Sections may be taller than one viewport. No nested scrollers, no wheel hijacking anywhere.
5. `prefers-reduced-motion` users get the full content with no motion.
6. Mobile can navigate the site (today the header nav is `hidden md:flex` with no alternative).

## Non-goals

- Migrating to Next.js, Nuxt, or any other framework.
- A server, API routes, a CMS, authentication.
- Prerendering / SSR / per-page OG metadata — that is Phase 2, planned separately.
- Adding a test runner (see Verification strategy in the plan).
- Redesigning the visual language, palette, or type scale.

## Anti-goals

- Reintroducing input interception "for the feel" in any form (`wheel`, `touchmove`,
  `preventDefault` on scroll).
- `scroll-snap-type: mandatory` on a root scroller.
- A fixed-height `html`/`body` or `#app` with an inner scroller.
- Keeping the old stage code "in case" behind a flag.

## Constraints (from the repo)

- Vue 3.5 + `<script setup>`, Vite 8, strict TypeScript 6 (`verbatimModuleSyntax`, `noUnusedLocals`,
  `noUnusedParameters`), ESLint 10.
- pnpm 11.22.0, Node 24.x. `pnpm build` = `vue-tsc -b && vite build` is the real gate.
- `@/` alias for all src imports; no relative imports.
- `MessageSchema = typeof en` — **`en.json` and `es.json` must stay structurally identical**, every
  key added must be added to both or the build fails.
- Accent/theme/locale are single `--accent` CSS var + `html.mocha|latte` + vue-i18n; global-state
  composables are initialized in `main.ts` before `app.mount()` (FOUC guard). Don't move that.
- Tailwind v4 with `@theme inline` binding `--accent` to `bg-accent` etc. Never hardcode accent colors.
- No tests, no CI. Deployment is Vercel (`@vercel/analytics`, `@vercel/speed-insights`).

## Approaches considered

**A. Native vertical scroll-snap + ScrollTrigger reveals — CHOSEN.** Sections are normal document
flow, `min-height: calc(100dvh - var(--header-h))`, `scroll-snap-align: start`, snap type
`y proximity` on the root scroller, toggled by a class on `<html>` for the deck route only.
Reveals via `ScrollTrigger.batch` on `[data-reveal]`. Net deletion of ~600 lines.

**B. ScrollTrigger-pinned horizontal deck.** Keeps the literal horizontal slide-out but pins a
tall spacer and pays for it in every pixel of scroll; touch and iOS toolbar resize are fragile.
Rejected: most likely to feel clever instead of good, and 2× the cost.

**C. Keep the stage, tune it.** Shorter transition, fix the cooldown buffer bug, accept vertical
swipes. Rejected: still no scrollbar, back button, deep links, or accessible scrolling, and the
nested-scroll problem in Projects remains.

**D. Migrate to Next.js.** Rejected: no server needs; the rewrite discards 2.9k lines of working
Vue/GSAP logic and would reproduce the same navigation. Nuxt would be the only defensible
framework swap, and even it buys nothing Phase 1 doesn't.

## Decisions

**D1. Deck = Hero + About only.** They are the two "poster" sections and fit one screen each.
Skills, Projects, Experience, Contact become pages. If two sections later feel too thin, About
moves to `/about` — a one-line route change, nothing is wasted.

**D2. Root scroller.** `html`/`body` lose `overflow: hidden` and the `height: 100%` chain. `#app`
becomes `min-height: 100dvh; display: flex; flex-direction: column`. No intermediate scroll
container anywhere.

**D3. Snap.** `html.is-deck` gets `scroll-snap-type: y proximity` and
`scroll-padding-top: var(--header-h)`, **inside `@media (min-width: 768px)` only**. Deliberately
`proximity`, never `mandatory`: mandatory traps users inside sections taller than the viewport — and
About *is* taller than one mobile viewport (five paragraphs), so on phones the deck is simply a
normal page with native scroll. Deck sections:
`min-height: calc(100dvh - var(--header-h)); scroll-snap-align: start`. The class is toggled from
route meta `{ deck: true }`. **Do not** put `scroll-behavior: smooth` on `html` — it would animate
route scroll-resets; smoothness is requested per navigation in `scrollBehavior`.

**D4. Header is sticky, not fixed.** It stays in flow (`position: sticky; top: 0`) with a
`bg-ctp-base/80 backdrop-blur` bar so page content never sits beneath a translucent gap.
`--header-h: 4rem`, `5rem` from `sm`.

**D5. Reveals.** One composable, `useScrollReveal(root, options)`, wraps
`ScrollTrigger.batch('[data-reveal]')` inside a `gsap.context` and reverts on unmount. It replaces
`useGsapReveal` (stage-only) and the stage's `playEntryStagger`. `data-slide-anim` / `data-slide-decor`
are renamed to `data-reveal`. With `prefers-reduced-motion: reduce`, it sets the final state
immediately and creates no triggers.

`useEntryTimeline` is also deleted, and its role needs stating precisely: it did **not** only gate
navigation — it played the scripted intro choreography for the header, header items and footer
(hero at 0 s, header at 1.0 s, items at 1.2 s, footer at 1.8 s, nav unlocked at 2.3 s). The intro
survives, but as **view-triggered reveals** rather than a fixed 2.3 s timeline: header and footer
reveal from `AppLayout`, hero items from `HomeView`, all with the same `data-reveal` treatment.
This is an intentional, visible change — the page is usable immediately instead of after a 2.3 s
sequence — and is the one place the "content arrives with motion" identity is simplified.

**D6. Active-nav highlighting** comes from `useActiveSection(ids)` (IntersectionObserver) on the
deck and from `route.name` on pages. One source: `AppHeader` receives nothing and reads
`useRoute()`; for deck sections it uses the observer result from a small shared composable.

**D7. Routing.** `vue-router` 4 with `createWebHistory`. Route table:

| name | path | view |
|---|---|---|
| `home` | `/` | `HomeView` (deck: Hero + About) |
| `skills` | `/skills` | `SkillsView` |
| `projects` | `/projects` | `ProjectsView` |
| `project` | `/projects/:slug` | `ProjectDetailView` |
| `experience` | `/experience` | `ExperienceView` |
| `contact` | `/contact` | `ContactView` |
| `not-found` | `/:pathMatch(.*)*` | `NotFoundView` |

All non-deck views are route-level dynamic imports. Deck sections stay eager.

**D8. `scrollBehavior`.** `savedPosition` when present (back/forward); `{ el: to.hash, top: headerH,
behavior: reducedMotion ? 'auto' : 'smooth' }` when a hash is present; `{ top: 0 }` otherwise.
On route change (not initial load) focus `<main id="main" tabindex="-1">` so screen readers land in
the new page.

**D9. `jumpById` survives, implemented on top of the router.** `AppLayout` provides
`jumpById(id)`: on `home`, `document.getElementById(id)?.scrollIntoView()`; otherwise
`router.push({ name: 'home', hash: '#' + id })`. Slide components keep calling
`useNavigation()`/`RouterLink` until their task removes it.

**D10. Projects list is a grid, not a wheel-powered pager.** The desktop block pager
(`onBlockWheel`, `animateToBlock`, dot pager) is deleted; five projects in a normal responsive grid
reads better and cannot fight the page scroll. Each card links to `/projects/:slug` via a title
`<RouterLink>` (no stretched-link wrapper, so the external Source/Download anchors stay valid
siblings) and keeps one reveal per card.

**D11. Project detail content lives in i18n**, keyed by slug, alongside the existing
`projects.items.<slug>.title|description`. New keys per slug: `role` (one short label, e.g.
"Gameplay Programmer"), `overview` (string[]), `highlights` (string[]). `role` is **translated** —
it goes in the locale files, never in `projects.ts`, or the Spanish site would show English job
titles. Shared labels: `projects.detail.year|stack|highlights|back`. `projects.ts` gains
`year: number`, `stack: string[]` (replacing the single `stack: string`) and
`getProject(slug): Project | undefined`.

Copy for all five slugs is **scaffolded placeholder prose in both languages**, each block prefixed
with a `TODO` marker in the locale file so it is obviously provisional and easy to find and rewrite.
Placeholder prose is written in the project's voice and stays close to the existing one-line
descriptions — it must not assert facts (metrics, awards, employers) that the user has not stated.

Unknown slug: `ProjectDetailView` renders `<NotFoundView v-if="!project" />` **in place, keeping the
URL**. No `beforeEnter` guard and no redirect — a redirect needs a canonical 404 route the router
does not have, rewrites the URL analytics would rather keep, and complicates the future prerender.

**D11b. The deck is not a dead end.** Home ends at the footer, and on mobile the header nav is
behind a disclosure button, so About closes with onward CTAs (Projects, Contact) and `AppFooter`
gains a compact nav row (About, Skills, Projects, Experience, Contact). Both reuse the existing
`nav.items.*` keys — no new copy beyond what D13 adds.

**D11c. Page rhythm.** Content pages (Skills, Projects, project detail, Experience) are top-aligned
flow with `py-16 sm:py-24` — never centered, so tall content never floats in a tall viewport.
Contact and 404 keep the poster treatment: `min-height: calc(100dvh - var(--header-h))` with
`items-center`.

**D12. SPA fallback.** `createWebHistory` requires a rewrite on Vercel: add
`vercel.json` with a catch-all → `/index.html`. Without it, hard-refreshing `/projects/alpha` 404s
at the edge. Phase 2 replaces this with real prerendered files.

**D13. Mobile navigation.** Below `md` the header keeps only the brand and a disclosure button; the
`LocaleSwitcher`, `ThemeToggle` and `AccentPicker` move **into the panel**, because three icon
buttons plus a hamburger next to the logo does not fit 360 px without crowding. The panel holds the
five nav links plus a settings row, has `aria-expanded`/`aria-controls`, and closes on navigation,
on link click and on `Escape`. Non-modal — no focus trap. At `md` and up the header is
`brand | nav | settings` exactly as today.

**D14. Custom cursor is desktop-only.** `CustomCursor` renders nothing unless
`(hover: hover) and (pointer: fine)`.

## What changes in the codebase

**Created**
- `src/router/index.ts` — router instance, `scrollBehavior`
- `src/components/layout/AppLayout.vue` — sticky header, `<main>`, `RouterView`, footer, deck class
- `src/views/{Skills,Projects,ProjectDetail,Experience,Contact,NotFound}View.vue`
- `src/components/projects/ProjectCard.vue`, `ProjectGrid.vue`
- `src/components/layout/MobileNav.vue`
- `src/composables/{useScrollReveal,useScrollProgress,useActiveSection,useDeckSnap}.ts`
- `vercel.json`

**Rewritten**
- `src/views/HomeView.vue` — deck only: Hero + About, no stage
- `src/App.vue` — `AppLayout` + `RouterView` + `CustomCursor`
- `src/components/layout/AppHeader.vue` — `RouterLink`s, mobile nav, duplicate `items` ref fixed
- `src/components/layout/AppFooter.vue` — progress from `useScrollProgress`
- `src/components/slides/SlideProjects.vue` → `src/components/projects/*` (grid)
- the five other `Slide*.vue` → `src/components/sections/*Section.vue` (no `active` prop)

**Deleted**
- `src/composables/useSlideNavigation.ts` (270 lines)
- `src/composables/useEntryTimeline.ts` (143)
- `src/composables/useGsapReveal.ts` (159)
- `src/components/layout/SlideStage.vue` + `SlideStage.types.ts`
- `src/composables/useNavigation.ts` (replaced by the router implementation)
- stage CSS in `src/style.css` (`.stage`, `.slide-panel`, `.slide-scroll` and its `:has()` rule)

**Unchanged**
- `src/data/{profile,skills,experience,accents}.ts`, both locale files (except additive keys),
  `useTheme`/`useAccent`/`useLocale`, `main.ts` init order, `vHoverGsap`, `useGsap`,
  `useReducedMotion`, `src/components/ui/*`.

`src/composables/useAmbientLoop.ts` is currently unreferenced. It stays as-is (documented in
AGENTS.md as the ambient-motion convention); removing it is out of scope.

## Risks

| Risk | Mitigation |
|---|---|
| Snap + header offset drifts at mobile toolbar heights | `scroll-padding-top: var(--header-h)` + `min-height: calc(100dvh - var(--header-h))`; snap is desktop-only (D3), so the mobile check is "no snap at all, native scroll reaches everything" at 360×640 |
| About outgrows one viewport on narrow screens | snap is behind `@media (min-width: 768px)` (D3); at 768 px verify About fits or is reachable without snap fighting the last paragraph |
| Route scroll reset animates because of a global `scroll-behavior: smooth` | never set it globally (D3) |
| ScrollTrigger positions stale after locale toggle or route change | revert via `useGsap` scope on unmount + `ScrollTrigger.refresh()` on locale change; verify after switching to Spanish on a long page |
| Deck class flip causes a scroll jump during transitions | toggle the class with `flush: 'sync'` so it is correct before the router's scroll reset |
| Deep-link hard refresh 404s on Vercel | `vercel.json` rewrite (D12) |
| Reveals leave content invisible if JS fails or triggers miscalculate | initial CSS state is *visible*; GSAP sets the hidden start state itself, and the reduced-motion path never hides anything |
| Removing `overflow: hidden` surfaces double scrollbars or iOS rubber-band artifacts | verify the deck ends exactly at the footer; `overscroll-behavior-y: contain` on `html.is-deck` |

## Phasing

**Phase 1 (this plan)** — router, layout, native scroll deck, four page views, project grid,
project detail, mobile nav, scroll behaviour, SPA fallback, perf pass. Site ships and is fully
navigable; still client-rendered as today, so no SEO regression.

**Phase 2 (separate plan)** — `vite-ssg` prerender + `@unhead/vue` for per-route title/description
/OG image, sitemap. One decision lands there: prerendered pages in both languages need `/en/…`
`/es/…` prefixes; without them the prerendered HTML is one language and the toggle client-swaps the
other. Wire prefixes then if sharing project links matters; skip if not.
