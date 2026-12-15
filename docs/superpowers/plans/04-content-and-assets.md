# Content & Assets Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the projects area from scaffolding into a real section — one entry for the project the owner
is actually starting (labelled "In development", no invented detail and no dead links), four clearly
labelled concepts, a featured-first grid that survives 1, 2 or 8 projects, a project page with a screenshot
grid, honest placeholder art where captures do not exist yet, and a 1200×630 sharing card generated for
every prerendered page — so the home-page plan can place the block without touching it again.

**Architecture:** Copy and status move into `src/data/projects.ts` + the two locale files; the presentation is split into `ProjectsSection` (heading + grid + optional cap and "view all"), `ProjectGrid` (the featured rule), `ProjectCard` and `ProjectArt` (image or labelled frame). The sharing cards are a second post-build pass alongside `gen-sitemap.ts`: `usePageSeo` announces an absolute `og:image` URL computed by `src/seo/og-image.ts`, and `scripts/gen-og.ts` reads each emitted page's own `<title>`, `og:image:alt`, `og:url` and `og:site_name` to render that exact card with resvg. No network, no browser, no runtime service.

**Tech Stack:** Vue 3.5, vue-router 5, vue-i18n 11, Vite 8 + `vite-ssg`, Tailwind v4 (Catppuccin), `@resvg/resvg-js` (devDependency), Playwright, Node 26, pnpm 12.28.0.

**Spec:** `docs/superpowers/specs/content-and-assets.md` — read it first; decisions D1–D14 are referenced by number below.

---

## Interfaces

These signatures are fixed by the plan. Build against them; do not redesign them mid-task.

```ts
// src/types/index.ts
export type ProjectSlug = 'dark-forest' | 'neon-runner' | 'voxel-shooter' | 'pixel-art-tool' | 'terra-gen'

export interface Project {
  slug: ProjectSlug
  year: number
  stack: string[]                    // may be empty — an unknown stack is not a made-up one
  status: 'shipped' | 'wip' | 'concept'
  cover?: string            // 16:9, e.g. '/projects/dark-forest/cover.webp'
  screenshots?: string[]    // 16:9, e.g. '/projects/dark-forest/shot-01.webp'
  links?: { source?: string; download?: string }
}

// src/seo/og-image.ts
export function ogImagePath(routePath: string): string   // '/' -> '/og/index.png'
export function ogImageUrl(siteUrl: string, routePath: string): string

// scripts/og/template.ts
export interface OgCardInput { title: string; subtitle: string; siteName: string; accent: string; secondary: string }
export function renderOgSvg(input: OgCardInput): string   // 1200x630 SVG string, no external refs
```

Component contracts:

```ts
// ProjectsSection.vue   props: { limit?: number; level?: 1 | 2 }
// ProjectGrid.vue       props: { items: Project[] }
// ProjectCard.vue       props: { project: Project; featured?: boolean }
// ProjectArt.vue        props: { title: string; caption?: string; src?: string }
```

---

## Prerequisites

- `main` is at `c6bb7eb` (plan 03 archived, clean, pushed). Branch: `feat/content-and-assets`.
- `pnpm lint:check && pnpm build && pnpm test:e2e` is green on `main`: **99 passed, 7 skipped** locally.
- `pnpm test:e2e` builds first. **Never run bare `playwright test`** — it tests a stale `dist/`.
- The only pre-existing lint noise is one `vue/no-v-html` warning in `AboutSection.vue`. It stays.
- **What the owner supplied about the first project** (all of it — do not add to it): it is a game called
  **Dark Forest**; the repository is `github.com/dreamy-studio/dark-forest`, **private and empty**
  (`"Test only."`, 0 commits, created 2026-12-15); it is the next project. No engine, genre, platform,
  screenshots or public link exists. A private repo URL 404s for visitors, so it is **not linked** (D11).

---

## Task 1: Rename the placeholder slot to the real project

`alpha` is not a name for anything — it is an unused placeholder at `/projects/dark-forest`. Rename it now, while
nothing links to the site (D13).

- [ ] **Step 1: Rename the slug in the data module**

`src/data/projects.ts` — the first entry becomes:

```ts
{
  slug: 'dark-forest',
  year: 2026,
  stack: [],            // engine not chosen yet — an empty array is the honest value (D5a)
  status: 'wip',
  // no links: the repository is private and empty (D11)
  // no cover / screenshots yet: ProjectArt renders labelled frames (D4)
},
```

The other four entries keep their slugs and stay where they are; Task 2 gives them `status: 'concept'`.

- [ ] **Step 2: Rename the slug everywhere it is hardcoded**

```bash
grep -rn "'alpha'\|Project Alpha" src e2e docs AGENTS.md
```

Expected hits, all of which change to `dark-forest`:

- `src/types/index.ts` (the union — Task 2 rewrites it anyway),
- `e2e/routes.spec.ts`, `e2e/i18n.spec.ts`, `e2e/hydration.spec.ts`, `e2e/motion.spec.ts`,
  `e2e/history.spec.ts`, `e2e/navigation.spec.ts`.

Leave `e2e/routes.spec.ts`'s **heading** expectations alone; Task 6 changes the title and adjusts them.

- [ ] **Step 3: Verify and commit**

```bash
pnpm lint:check && pnpm type-check && pnpm build && pnpm test:e2e
```

Expected: **99 passed, 7 skipped**. `dist/projects/dark-forest.html` exists; `dist/projects/dark-forest.html`
does not. If a spec still points at `alpha`, it fails here — fix the spec, not the URL.

```bash
git add src/data/projects.ts src/types/index.ts e2e
git commit -m "refactor(projects): rename the placeholder slot to dark-forest"
```

---

## Task 2: Model status, optional art and optional links

- [ ] **Step 1: Update the type**

`src/types/index.ts` — replace the `Project` interface with the one in **Interfaces**. `slug` becomes
`ProjectSlug` (exported), `status: 'shipped' | 'wip' | 'concept'` is required, `cover`/`screenshots`/`links`
are optional.

- [ ] **Step 2: Label the four concepts**

In `src/data/projects.ts`, leave `dark-forest` as Task 1 wrote it. For the other four:

- add `status: 'concept'`,
- delete the whole `links` object (no outbound buttons at all, per D5),
- delete `cover` (the component supplies the frame, per D4).

`getProject` and any other export in that file stay as they are.

- [ ] **Step 3: Type-check**

```bash
pnpm type-check
```

Expected: the two consumers (`ProjectCard.vue`, `ProjectDetailView.vue`) fail on `project.links` /
`project.cover` being possibly undefined. That is the point — Task 3 and Task 5 fix them. Do **not**
commit yet; commit at the end of Task 3, when the tree type-checks again.

---

## Task 3: Status chip, no buttons without links, image or frame

- [ ] **Step 1: Create `src/components/projects/ProjectArt.vue`**

```vue
<script setup lang="ts">
defineProps<{ title: string; caption?: string; src?: string }>()
</script>
```

- With `src`: `<img :src="src" :alt="caption ? `${title} — ${caption}` : title" class="h-full w-full object-cover" loading="lazy" decoding="async">`.
- Without `src`: a 16:9 frame — `bg-ctp-crust`, a faint grid or gradient using accent-tinted borders, the
  title in `text-ctp-subtext0`, the caption under it in `text-ctp-overlay1`, and a small
  `{{ t('projects.placeholder') }}` label in a pill. The frame's root carries
  `data-testid="project-art-placeholder"` and `role="img"` with
  `:aria-label="caption ? `${title} — ${caption} — ${t('projects.placeholder')}` : `${title} — ${t('projects.placeholder')}`"`.
  No `<img>`, no remote asset, no invented screenshot.
- Root element for both branches: a `relative aspect-video w-full overflow-hidden` container so callers do
  not need to know which branch rendered.

- [ ] **Step 2: Rewrite the card's media and meta row**

`src/components/projects/ProjectCard.vue`:

- props gain `featured?: boolean`; root `<article>` gains
  `:class="props.featured ? 'sm:col-span-2' : ''"` alongside its existing classes (keep
  `data-testid="project-card"`).
- the `<img>` block is replaced with `<ProjectArt :title="t(`projects.items.${props.project.slug}.title`)" :src="props.project.cover" />`
  with `class="block"`. A two-column card is already twice as wide, so its cover is twice as tall — no
  extra aspect class is needed (D1).
- a status chip after the description, rendered for any status other than `'shipped'`, from a single
  source so the card and the page cannot disagree:

```vue
<span
  v-if="props.project.status !== 'shipped'"
  class="border-ctp-surface2 text-ctp-overlay1 w-fit rounded-full border px-2 py-0.5 text-[11px] font-medium tracking-wide uppercase"
  data-testid="project-status"
  :data-status="props.project.status"
>{{ t(`projects.status.${props.project.status}`) }}</span>
```

- the button row renders only when `props.project.links` exists; inside it, the Source anchor is
  `v-if="props.project.links.source"` and Download is `v-if="props.project.links.download"`. A card with
  no links renders no `<a>` outside its title link.

- [ ] **Step 3: Keep the home-safe detail page compiling**

`src/views/ProjectDetailView.vue` — only the mechanical fixes here (the real page work is Task 6):

- cover block → `<ProjectArt :title="..." :src="project.cover" />` inside the existing rounded container,
- the status chip goes beside the role line, same markup, `data-testid` and `data-status` as the card,
- the outbound button row is wrapped in `v-if="project.links"`, with the same per-link `v-if`s.

- [ ] **Step 4: Add the new locale keys**

`src/i18n/locales/en.json` under `projects`:

```json
"status": { "wip": "In development", "concept": "Concept" },
"placeholder": "Placeholder"
```

`src/i18n/locales/es.json`:

```json
"status": { "wip": "En desarrollo", "concept": "Concepto" },
"placeholder": "Marcador"
```

Both files must stay structurally identical (`MessageSchema = typeof en`).

- [ ] **Step 5: Verify and commit**

```bash
pnpm lint:check && pnpm type-check
```

Expected: clean. Then:

```bash
git add src/types/index.ts src/data/projects.ts src/components/projects src/views/ProjectDetailView.vue src/i18n/locales
git commit -m "feat(projects): label in-development and concept work, render honest placeholder art"
```

---

## Task 4: One projects section, used by the route and ready for the deck

- [ ] **Step 1: Make the grid take its items**

`src/components/projects/ProjectGrid.vue`:

```vue
<script setup lang="ts">
import type { Project } from '@/types'
import ProjectCard from '@/components/projects/ProjectCard.vue'

defineProps<{ items: Project[] }>()
</script>

<template>
  <div class="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
    <ProjectCard
      v-for="(project, index) in items"
      :key="project.slug"
      :project="project"
      :featured="index === 0"
      data-reveal
    />
  </div>
</template>
```

Delete the `@/data/projects` import from this file — the section owns the data.

- [ ] **Step 2: Create `src/components/sections/ProjectsSection.vue`**

Props `{ limit?: number; level?: 1 | 2 }` (default `level: 2`). Body:

```ts
const props = withDefaults(defineProps<{ limit?: number; level?: 1 | 2 }>(), { level: 2 })
const { t } = useI18n()
const root = useTemplateRef<HTMLElement>('root')
useScrollReveal(root)
const shown = computed(() => (props.limit ? projects.slice(0, props.limit) : projects))
```

Template: wrap in `<div ref="root">`, a `<section id="projects" class="w-full py-16 sm:py-24" aria-label="Projects">` (keep the markup `ProjectsView` has today: `flex flex-col gap-6 section-container sm:gap-10`), then:

- `<SectionHeading :level="props.level" shimmer>{{ t('projects.heading') }}</SectionHeading>`
- `<ProjectGrid :items="shown" />`
- when `props.limit` is set and it is smaller than `projects.length`, a `RouterLink` to `{ name: 'projects' }`
  reading `{{ t('projects.viewAll') }}` with the same muted/underline-on-hover styling used by other
  section links, wrapped in `data-reveal`.

- [ ] **Step 3: Point the route at the section**

`src/views/ProjectsView.vue` becomes:

```vue
<script setup lang="ts">
import ProjectsSection from '@/components/sections/ProjectsSection.vue'
</script>

<template>
  <ProjectsSection :level="1" />
</template>
```

- [ ] **Step 4: Add the "view all" string**

`en.json`: `"viewAll": "View all projects"`; `es.json`: `"viewAll": "Ver todos los proyectos"` (both under
`projects`).

- [ ] **Step 5: Verify and commit**

```bash
pnpm lint:check && pnpm type-check && pnpm test:e2e
```

Expected: **99 passed, 7 skipped**, unchanged — `/projects` renders the same five cards, the first one now
spanning two columns on `sm+`. `e2e/routes.spec.ts` (`toHaveCount(5)`) and `e2e/history.spec.ts` are the
ones that would break if the extraction went wrong.

```bash
git add src/components src/views/ProjectsView.vue src/i18n/locales
git commit -m "feat(projects): extract a reusable projects section with a feature slot"
```

---

## Task 5: The screenshot grid

- [ ] **Step 1: Add the shots contract to the type**

`Project.screenshots?: string[]` is already in the type (Task 2). Captions come from the locale files, not
from the data module.

- [ ] **Step 2: Render the grid in `ProjectDetailView.vue`**

After the highlights block and before the links row, add:

```vue
<div class="flex max-w-5xl flex-col gap-4">
  <h2 data-reveal class="text-ctp-text text-xl font-semibold sm:text-2xl">
    {{ t('projects.detail.screenshots') }}
  </h2>
  <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
    <figure v-for="(shot, i) in screenshots" :key="i" data-reveal class="flex flex-col gap-2">
      <ProjectArt class="rounded-xl" :title="title" :caption="shot.caption" :src="shot.src" />
      <figcaption class="text-ctp-overlay1 text-xs">{{ shot.caption }}</figcaption>
    </figure>
  </div>
</div>
```

with, in the script:

```ts
const screenshots = computed(() => {
  const slug = project.value?.slug
  if (!slug) return []
  const caption = (tm(`projects.items.${slug}.shots`) as string[]) ?? []
  const src = project.value.screenshots ?? []
  const count = Math.max(caption.length, src.length, 2)   // D6: never an empty section
  return Array.from({ length: count }, (_, i) => ({
    caption: caption[i] ?? title.value,
    src: src[i],
  }))
})
```

and `const title = computed(() => (project.value ? t(`projects.items.${project.value.slug}.title`) : ''))`.
Reuse `title` for the cover's `ProjectArt` and the `<h1>` so there is one source for it.

Guard the whole section on `project.value` (the existing `v-else` on the `<section>` already does this).

- [ ] **Step 2b: Switch the list heading by status, and hide an empty Stack block**

Same view:

- the list under the write-up is headed by
  `t(project.status === 'wip' ? 'projects.detail.nextSteps' : 'projects.detail.highlights')` (D5a) — a
  project that has not shipped gets "Next steps", not "Highlights",
- the Stack meta block renders only when `project.stack.length > 0`; a project whose engine is not chosen
  yet shows Year and the status chip, not an empty row of chips.

- [ ] **Step 3: Add the caption block for all five projects**

`en.json` — inside each `projects.items.<slug>`:

```json
"shots": ["<intended shot 1>", "<intended shot 2>"]
```

Two captions per project, naming the shots the project will show (e.g. `"Overworld traversal"`,
`"Inventory UI"`). Concepts are allowed to name intended shots because the frame behind them is visibly a
placeholder (D4). **Dark Forest's captions must be genre-free** — nothing is known about the game yet, so
use `["First playable", "Work in progress"]` (es: `["Primera versión jugable", "Trabajo en curso"]`). No
caption may describe a genre, engine, mechanic or platform (D11). Spanish mirror in `es.json`, same shape,
translated.

Also add under `projects.detail`: `"screenshots": "Screenshots"`, `"nextSteps": "Next steps"` (en) /
`"screenshots": "Capturas"`, `"nextSteps": "Próximos pasos"` (es).

- [ ] **Step 4: Verify and commit**

```bash
pnpm lint:check && pnpm type-check && pnpm build
```

Expected: build succeeds; `dist/projects/dark-forest.html` contains two `data-testid="project-art-placeholder"`
frames and the "Screenshots" heading.

```bash
git add src/views/ProjectDetailView.vue src/i18n/locales
git commit -m "feat(projects): give every project page a captioned screenshot grid"
```

---

## Task 6: Rewrite the copy (no sentence admits it is a placeholder)

- [ ] **Step 1: Write the ten blocks**

For each of the five projects, in both locales, replace `description`, `overview` and `highlights`:

- delete the `"// TODO: replace placeholder copy": true` key from every block (it is currently in all ten),
- delete every sentence that says the write-up is provisional, close to the summary, or a placeholder,
- `dark-forest` has no stack, no engine, no genre, no screenshots and no public link. Its copy says it has
  started, that it is a game, and what happens next — nothing more (D10, D11),
- the four concepts use present tense about the intended problem and approach and never imply a release,
  a user, a download or a measurement (D10).

Keep the existing block structure: `title`, `description`, `role`, `overview: string[] (2–3)`,
`highlights: string[] (3)`, `shots: string[] (2)`.

- [ ] **Step 2: Assert nothing placeholder-ish survives**

```bash
grep -n "TODO\|provisional\|placeholder" src/i18n/locales/en.json src/i18n/locales/es.json
```

Expected: no output. Every block now carries `title`, `description`, `role`, `overview` (2–3),
`highlights` (3), `shots` (2). For `dark-forest` the array under `highlights` holds **next steps**, not
completed work (D5a) — the heading switches to "Next steps" in Task 5.

A project name is a proper noun: **"Dark Forest" stays "Dark Forest" in Spanish**, so the specs that
hardcode the old title must change in this commit — `e2e/routes.spec.ts` (`/project alpha/i`,
`/proyecto alpha/i`) and `e2e/i18n.spec.ts` (the `not.toHaveText(/project alpha/i)` pair). The Spanish
heading now matches the English one, so the i18n spec must assert a **translated** string instead — the
`h2` reading `/capturas/i` and the page's `figcaption` text. That is a stronger check than "the heading
looks different in Spanish".

- [ ] **Step 3: Verify and commit**

```bash
pnpm lint:check && pnpm build && pnpm test:e2e
```

Expected: all green. Titles in `dist/*.html` are the new ones.

```bash
git add src/i18n/locales e2e
git commit -m "content(projects): replace the placeholder write-ups in both languages"
```

---

## Task 7: Announce a 1200×630 sharing image on every page

- [ ] **Step 1: Create `src/seo/og-image.ts`**

```ts
/** '/', '/es', '/projects/dark-forest' -> '/og/index.png', '/og/es.png', '/og/projects/dark-forest.png' */
export function ogImagePath(routePath: string): string {
  const clean = routePath.split('?')[0].split('#')[0].replace(/^\/+|\/+$/g, '')
  return `/og/${clean === '' ? 'index' : clean}.png`
}

export function ogImageUrl(siteUrl: string, routePath: string): string {
  return `${siteUrl.replace(/\/+$/, '')}${ogImagePath(routePath)}`
}
```

- [ ] **Step 2: Emit the image tags in `src/seo/usePageSeo.ts`**

Add a `subtitle` to the `page` computed: project pages join only the parts that exist —
`[t('projects.items.<slug>.role'), String(project.year), ...project.stack].join(' · ')` — so a project
with an empty `stack` (Dark Forest) cannot emit a trailing separator (D5a); every other page uses
`t('hero.tagline')` (it already reads as the site tagline — do not add a new key).

Then, in the non-404 return (the 404 branch keeps no image at all — a 404 must not be shared):

- `og:image` → `ogImageUrl(SITE_URL, route.path)`,
- `og:image:width` → `'1200'`, `og:image:height` → `'630'`,
- `og:image:alt` → the subtitle line (this is the card's subtitle, per D7/D9),
- `twitter:image` → the same URL,
- change `twitter:card` from `summary` to `summary_large_image`.

- [ ] **Step 3: Verify what the pages announce**

```bash
pnpm build
grep -o 'property="og:image" content="[^"]*"' dist/projects/dark-forest.html dist/es/projects/dark-forest.html dist/index.html
grep -c 'summary_large_image' dist/index.html
```

Expected: three absolute URLs ending `/og/projects/dark-forest.png`, `/og/es/projects/dark-forest.png`,
`/og/index.png`; one `summary_large_image`. The files do not exist yet — Task 8 writes them.

- [ ] **Step 4: Commit**

```bash
git add src/seo src/i18n/locales
git commit -m "feat(seo): announce a per-route sharing image"
```

---

## Task 8: Generate the cards at build time

- [ ] **Step 1: Install the rasteriser and commit the fonts**

```bash
pnpm add -D @resvg/resvg-js
mkdir -p assets/fonts
curl -sSLo assets/fonts/Inter-Regular.ttf "https://fonts.gstatic.com/s/inter/v21/UcCO3FwrK3iLTeHuS_nVMrMxCp50SjIw2boKoduKmMEVuLyfAZ9hjQ.ttf"
curl -sSLo assets/fonts/Inter-Bold.ttf    "https://fonts.gstatic.com/s/inter/v21/UcCO3FwrK3iLTeHuS_nVMrMxCp50SjIw2boKoduKmMEVuFuYAZ9hjQ.ttf"
curl -sSLo assets/fonts/OFL.txt "https://raw.githubusercontent.com/rsms/inter/master/LICENSE.txt"
file assets/fonts/Inter-Regular.ttf assets/fonts/Inter-Bold.ttf
```

Expected: both report `TrueType Font data`; `OFL.txt` is the SIL Open Font License 1.1. If a download
returns HTML (a redirect or a 404 page), stop — the committed font must be genuine.

- [ ] **Step 2: Write `scripts/og/template.ts`**

Export `OgCardInput` and `renderOgSvg(input): string` returning a self-contained 1200×630 SVG:

- background `#1e1e2e`, a diagonal band of `accent` → `secondary` at low opacity, a 1px `#313244` border
  inset by 40px,
- `title` at `font-family="Inter" font-weight="700"`, sized 84px, wrapped by hand onto at most two lines
  (split on words; a helper that measures nothing, ~18 chars per line),
- `subtitle` at 34px `#a6adc8` under it,
- the site name (`siteName`) at 26px `#6c7086` in the bottom-left, `1200×630` nothing else.
- **No `<image>` elements, no external `href`** (D7a). Escape `&`, `<`, `>` in every interpolated string.
- `accent`/`secondary` come from a deterministic pick: hash the route path, index into a fixed list of
  Catppuccin Mocha pairs (`['#cba6f7', '#7c3aed']`, `['#94e2d5', '#209fb5']`, `['#fab387', '#fe640b']`,
  `['#a6e3a1', '#40a02b']`, `['#f5c2e7', '#ea76cb']`) — same path, same colours, same build.

- [ ] **Step 3: Write `scripts/gen-og.ts`**

Mirror the structure of `scripts/gen-sitemap.ts`:

1. walk `dist/**/*.html`, drop anything ending `404.html`,
2. map each file to its route path (`index.html` → `/`, `es.html` → `/es`, `es/skills.html` → `/es/skills`),
3. read the file as text and extract `<title>`, `<meta property="og:image:alt" content="…">`,
   `<meta property="og:url" content="…">` and `<meta property="og:site_name" content="…">` — decode
   `&amp;`/`&#39;`/`&quot;`/`&lt;`/`&gt;` before use,
4. title = the `<title>` with a trailing ` — <site name>` / ` - <site name>` suffix stripped (the site name
   is drawn in the footer instead),
5. `mkdirSync(dirname(out), { recursive: true })`, render, and write the PNG to
   `join('dist', ogImagePath(routePath))`,
6. `console.log` the count, e.g. `20 og cards`.

A page missing `og:image:alt` or `og:url` is a bug in `usePageSeo` — throw with the file path rather than
silently skipping it (a page that cannot describe itself should not get a card).

Fonts: `new Resvg(svg, { font: { loadSystemFonts: false, fontFiles: ['assets/fonts/Inter-Regular.ttf', 'assets/fonts/Inter-Bold.ttf'], defaultFontFamily: 'Inter' } })`
then `.render().asPng()`.

- [ ] **Step 4: Chain it into the build**

`package.json`:

```json
"build": "vue-tsc -b && vite-ssg build && node scripts/gen-sitemap.ts && node scripts/gen-og.ts"
```

`tsconfig.node.json`: add `"scripts/**/*.ts"` is already there — extend `include` with
`"src/seo/og-image.ts"` so the script's import type-checks (the same TS6307 situation plan 03 hit with
`src/seo/site.ts`).

- [ ] **Step 5: Verify the output**

```bash
pnpm build
find dist/og -name '*.png' | wc -l          # expect 20
file dist/og/index.png dist/og/es/projects/dark-forest.png
node -e "const {readFileSync}=require('fs');const b=readFileSync('dist/og/index.png');console.log(b.readUInt32BE(16), b.readUInt32BE(20))"
```

Expected: 20 PNGs, each `PNG image data, 1200 x 630`, and the width/height read as `1200 630`. Open
`dist/og/index.png` and one project card to confirm the text is rendered (not blank boxes) — a missing
font renders nothing, which the byte count alone would not catch.

- [ ] **Step 6: Commit**

```bash
git add package.json pnpm-lock.yaml tsconfig.node.json scripts assets/fonts
git commit -m "build(og): generate a sharing card for every prerendered route"
```

---

## Task 9: Pin the contracts with tests

- [ ] **Step 1: Create `e2e/projects.spec.ts`** (import `test`/`expect` from `./fixtures`)

Tests:

1. **status labels match the data** — `/projects`: `[data-testid="project-card"]` count is 5; exactly one
   `[data-testid="project-status"][data-status="wip"]` reading "In development"; exactly four
   `[data-status="concept"]` reading "Concept"; the first card (Dark Forest) carries the `wip` chip.
2. **no outbound project links exist today** — on `/projects`, every card outside its title link has no
   `<a>` with an external `href`; then, for all five slugs, open the detail page and assert the same. This
   is the guard that stops a private repository URL from reaching the page (D11).
3. **the in-development entry reads as unfinished** — `/projects/dark-forest`: the `wip` chip is present,
   the list heading matches `/next steps/i` and not `/highlights/i`, the Stack block is absent, and no
   `a[target="_blank"]` exists.
4. **every project page has one h1 and a captioned screenshot grid** — loop the five slugs: one `h1`, a
   `h2` matching `/screenshots|capturas/i`, `figure` count ≥ 2, every `figure` has a non-empty
   `figcaption`.
5. **every card link resolves** — collect the five card `href`s and `page.request.get` each, expecting 200.
6. **Sharing cards** — for `/`, `/projects/dark-forest`, `/es/projects/dark-forest`, `/es`: `og:image` starts with
   `https://`, `twitter:card` is `summary_large_image`, `og:image:width`/`:height` are `1200`/`630`, and
   fetching `og:image` with its origin replaced by `baseURL` returns 200 with `content-type: image/png` and
   a body starting with the PNG signature (`\x89PNG`). 404 keeps none of these.
7. **Spanish pages get a Spanish card** — `/es/projects/dark-forest`'s `og:image` ends with
   `/og/es/projects/dark-forest.png`, and its `og:image:alt` differs from the English page's (the role is
   translated; the project name is not).

- [ ] **Step 2: Teeth-check the honesty tests**

Temporarily add `links: { source: 'https://github.com/dreamy-studio/dark-forest' }` to `dark-forest` in
`src/data/projects.ts`; `pnpm test:e2e` must fail test 2 (and test 3, which asserts the absence of external
anchors). Revert. Then set `dark-forest`'s `status` to `'shipped'` and confirm test 1 fails on the chip
count. Revert. Then temporarily change `ogImagePath`'s output for one route to a name the build does not
write; the image-fetch assertion in test 6 must fail with 404. Revert all three. A test that passes against
broken code is not a test.

- [ ] **Step 3: Run the full gate**

```bash
pnpm lint:check && pnpm build && pnpm test:e2e
```

Expected: everything passes; the local run grows from **99 passed / 7 skipped** by the new tests. Record the
exact counts in the commit message or the hand-off.

- [ ] **Step 4: Commit**

```bash
git add e2e/projects.spec.ts
git commit -m "test(e2e): pin the project honesty and sharing-card contracts"
```

---

## Task 10: Documentation

- [ ] **Step 1: `AGENTS.md`**

- `Project` shape: `status` (`'shipped' | 'wip' | 'concept'`), optional `cover`/`screenshots`/`links`,
  and `stack` may be empty. `ProjectArt` renders the frame when art is absent, so never commit placeholder
  images. Anything not shipped carries a visible status chip; a `wip` entry's list is headed "Next steps",
  not "Highlights".
- One projects block: `ProjectsSection` (`limit`, `level`) → `ProjectGrid` → `ProjectCard`; add a project by
  editing `src/data/projects.ts` plus both locale files, never a component.
- **Dark Forest is the owner's next project, not a shipped one.** Its repository is private and empty, so it
  has no link, no stack and no captures; the copy says only that it has started and what is next. When the
  repo has content: fill `stack`, add `links.source`, drop in `cover`/`screenshots`, flip `status` to
  `'shipped'`, and update the two e2e tests that forbid outbound links and require the `wip` chip.
- Sharing cards: `usePageSeo` announces `og:image` via `src/seo/og-image.ts`; `scripts/gen-og.ts` writes
  the matching PNG from the page's own `<title>`, `og:image:alt` and `og:url`. Change a title and the card
  follows on the next build. Fonts are committed under `assets/fonts/` because resvg cannot read the
  `woff2` we ship to browsers.
- Build chain now ends `… && node scripts/gen-sitemap.ts && node scripts/gen-og.ts`.

- [ ] **Step 2: `docs/superpowers/README.md`**

- move plan 04 from "Next — not yet written" into "Landed" when it lands (Task 11), with the real PR/CI
  reference,
- while it is live, list it under "In flight" and keep `plans/`/`specs/` non-empty,
- fix the standing nit: the **Prerender/SEO** row says every route has canonical/hreflang; the 404 is
  `noindex` by design and has neither,
- drop the "Five `TODO: replace placeholder copy` blocks" gap once Task 6 lands, and re-word plan 05's
  dependency if 04 changes it,
- record that `/projects/alpha` became `/projects/dark-forest` (the old slug was never linked publicly).

- [ ] **Step 3: Commit**

```bash
git add AGENTS.md docs/superpowers/README.md
git commit -m "docs: record the projects section, sharing cards and content rules"
```

---

## Task 11: Open the PR (needs explicit owner approval)

- [ ] **Step 1: Confirm with the owner before pushing.** Do not push, open a PR, or merge unprompted.
- [ ] **Step 2:** push the branch, open the PR with `/usr/bin/gh -R dreamy-studio/ddreamm7-portfolio` (the
  `gh` mise shim is broken; repo remotes point at `dreamystudio-dev/…`, which 301s).
- [ ] **Step 3:** wait for CI. The workflow runs `pnpm build` **before**
  `playwright install` (D9a) — if the build needs a browser, this is where it shows up.
- [ ] **Step 4:** after merge, archive per the board's rules
  (`git mv plans/04-content-and-assets.md archive/plans/`, same for the spec, then flip the rows) in a
  separate commit.

---

## Verification reference

| Command | Proves |
|---|---|
| `pnpm lint:check` | no lint errors (one pre-existing `v-html` warning is expected) |
| `pnpm type-check` | the `Project` shape change reached every consumer |
| `pnpm build` | prerender + sitemap + 20 PNG sharing cards, offline |
| `pnpm test:e2e` | builds, then the full Playwright suite against `dist/` on 4173 |
| `find dist/og -name '*.png' \| wc -l` | one card per real route (20) |
| `grep -n "TODO\|provisional\|placeholder" src/i18n/locales/*.json` | no placeholder copy left (D10) |

**Never** run bare `pnpm exec playwright test` against a tree you have not just built.
