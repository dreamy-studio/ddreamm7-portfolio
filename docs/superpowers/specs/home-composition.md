# Home composition — design

The home page currently shows only Hero and About; Skills, Projects, Experience and Contact live on
their own routes. Those three latter pages are thin, and the owner wants everything reachable by
scrolling. This design puts every section on `/` (previewing Projects), and deletes the three routes
whose content it absorbs.

**Approach (agreed with the owner):** full sections on the home page; Projects shows a capped preview
with its existing "View all projects" link to `/projects`; `/skills`, `/experience` and `/contact` are
deleted, not redirected (the site is pre-launch and nothing links to them). Project detail pages stay.

## Decisions

### D1. Home composition and order

`/` renders, in order: Hero, About, Skills, Projects (`:limit="3"`, i.e. the featured card plus two),
Experience, Contact. Projects was chosen for the preview because its five entries make a full grid too
heavy for a one-page portfolio; every other section fits whole.

### D2. Routes removed

- Remove `skills`, `experience`, `contact` from `src/router/routes.ts` and delete `SkillsView.vue`,
  `ExperienceView.vue`, `ContactView.vue`.
- Keep `home`, `projects`, `project`, `not-found`. Spanish aliases for the removed routes go with them.
- The removed URLs return the real 404 (`/skills`, `/es/experience`, …). No redirect layer, no stub
  documents, no `vercel.json` additions.
- `includedRoutes` in `src/main.ts` drops the three paths and keeps `'/'`, `'/projects'`, `'/404'` plus
  the five project slugs. Result: **14 indexable URLs and 14 sharing cards** (home, projects, five
  details × two locales), 16 emitted HTML files including both 404s.

### D3. Navigation

`NAV_SECTIONS` becomes: About → `#about`, Skills → `#skills`, Projects → route `projects`, Experience →
`#experience`, Contact → `#contact`.

- On `/`, the anchor entries scroll and the Projects entry navigates to the full page.
- From `/projects` or a project page, the anchor entries resolve to `{ name: 'home', hash: '#…' }`, so
  they return home and land on the section.
- Locale safety comes from the existing guard in `src/main.ts`: a name-based target resolves to `/`,
  the guard sees the current path is `/es/…`, and re-prefixes it to `/es#…` (hash preserved). No
  `NAV_SECTIONS` composable is needed; one e2e assertion pins it (`/es/projects` → About lands on
  `/es#about`).
- The Hero and About CTAs that currently point at `{ name: 'contact' }` change to
  `{ name: 'home', hash: '#contact' }`, which behaves the same from home and from `/projects`.
- `isNavItemCurrent` keeps Projects current on `projects` and `project`, and also when the home page's
  `activeSection` is `projects` (the preview is in view); the other four entries are current only
  through `useActiveSection`, which now observes all six section ids on `/`.
- Header and footer share `NAV_SECTIONS`, so both change together.

### D4. Headings

Home keeps exactly one `h1` (hero). Every merged section heading becomes `h2` — `SectionHeading` is
called with `level="2"` on home. Project pages keep `h1` for the project title and `h2` for list
headings. This is asserted (one `h1` per page) rather than left to review.

### D5. Deck behaviour

Hero and About keep `deck-section`; merged sections keep their natural height and do not snap. Desktop
proximity snap stays as it is. `ContactSection` loses its `min-h-[calc(100dvh-var(--header-h))]` and
uses the standard `py-16 sm:py-24`, since it is no longer a standalone full-viewport page.

### D6. Scroll reveals

One reveal owner per page. `ProjectsSection` stops calling `useScrollReveal` itself (it would double up
with the page root); `ProjectsView` calls it, exactly as the other views already do. `HomeView`'s single
`useScrollReveal(deck)` then covers every `[data-reveal]` in the six sections.

### D7. Metadata and copy

- Home title/description stay the site's primary metadata; the copy may mention that skills, projects,
  experience and contact are all on the page — an edit to both locale files, no new keys beyond what
  exists.
- No OG or canonical work: the per-route system from plan 04 already derives everything from the routes
  that remain.

### D8. Tests

- `routes.spec.ts`: drop the three routes; assert their old URLs land on the 404 page with a real 404.
- `navigation.spec.ts`: header/footer anchor navigation scrolls home to the right section; Projects
  still reaches `/projects`.
- New `home-sections.spec.ts`: all six section ids present in order, one `h1`, Projects preview shows
  exactly three cards and the "View all projects" link leads to `/projects`.
- `i18n.spec.ts`, `history.spec.ts`, `hydration.spec.ts`, `motion.spec.ts`: update the paths that point
  at deleted routes; history now exercises home ↔ projects ↔ detail.
- Existing project honesty/OG specs are untouched.

### D9. Order relative to the rest

The home composition lands **after** the design system plan, so it places finished sections instead of
restyling pages that are about to move, and **after** plan 04 merges (it uses `ProjectsSection`'s
`limit` and the plan-04 project pages). It also lands before ops' sitemap resubmit, which should only be
done once the URL set is final. Execution order: 04 → 05 (design system) → 06 (home composition) → 07
(ops).

## Non-goals

- No new content, sections or projects.
- No redirects or SEO preservation for the deleted routes.
- No change to project detail pages beyond the shared component styling.
