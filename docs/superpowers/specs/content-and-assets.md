# Content & Assets — Design

**Status:** active — plan `04`
**Date:** 2026-12-14
**Repo:** `ddreamm7-portfolio`
**Plan:** `docs/superpowers/plans/04-content-and-assets.md`

## Intent

The projects area is scaffolding dressed as a portfolio. Five entries share one abstract SVG cover,
every write-up says in prose that it is provisional, every link is a placeholder (`github.com/ddreamm7`
for all five, `/releases/latest` for all five), there is not a single screenshot, no project page has a
sharing image, and the grid only exists on `/projects`.

At the same time the home page shows only `hero` and `about`; the other four sections are reachable only
by URL. A separate urgent plan will compose the home page. This design makes the projects block a real
section — honest about what shipped, complete as a case study, and mountable both on the home deck and
on its own route — so that plan can place it without touching it again.

## Goals

1. One real project (`alpha`) presented as shipped; the other four labelled **Concept** and carrying no
   outbound links.
2. A reusable projects block: featured-first grid, capped by an optional `limit`, followed by a
   "View all projects" link when capped. `/projects` uses the full list; the home plan will use a cap.
3. A project page worth landing on: cover, role/year/stack, write-up, highlights, and a two-up
   screenshot grid with captions.
4. A 1200×630 sharing card for every prerendered route, generated at build from the page's own cover and
   title — no runtime service, no external host.
5. Copy for all five projects in both languages, with no sentence that admits it is placeholder.
6. Honest art until real captures exist: a neutral frame that says it is a placeholder, never invented
   screenshots or invented poster art.

## Non-goals

- Composing the home page, moving sections onto it, or changing the deck behaviour. That is the urgent
  follow-up plan.
- Capturing real screenshots, or buying/creating custom artwork.
- Route-aware analytics, Core Web Vitals per route, preview deploys, the rename (plan 05).
- Long-form case studies (video, diagrams, before/after); the current overview + highlights shape stays.

## Anti-goals

- A generated image that reads as a screenshot of software that does not exist.
- Concept entries that look identical to shipped work, or links that 404.
- Two implementations of the project grid (one for the route, one for home).
- A runtime OG endpoint, a third-party image service, or any build step that reaches the network.
- Per-locale cover art — one image set serves both languages.
- Copy that invents users, downloads, benchmarks or outcomes.

## Constraints

- Static build (`vite-ssg`) with no network access at build time; everything is local and deterministic.
- `en.json` and `es.json` stay structurally identical (`MessageSchema = typeof en`).
- Locale is the URL prefix; `route.alias` stays the only mechanism, and page head stays owned by
  `usePageSeo()`.
- Strict TypeScript, `noUnusedLocals`/`noUnusedParameters`, `verbatimModuleSyntax`.
- Assets are self-hosted under `public/`; no external image origins anywhere.
- The existing card, chip and section-heading components stay; no design-system rewrite.

## Approaches considered

**Screenshot layout on the project page.** (a) Two-up grid under the write-up, every shot visible
without interaction; (b) horizontal strip with a lightbox; (c) full-width shots interleaved with prose.
Chosen: **a** — it survives any shot count from one to ten, needs no lightbox, and keeps the page
scannable. Strip hides most of the evidence behind a gesture; interleaved needs copy per shot that does
not exist yet.

**Grid rule as the list grows.** (a) Uniform cards (today); (b) first card spans two columns and gets a
taller cover; (c) one wide feature panel plus compact rows. Chosen: **b** — with one or two projects the
row reads as deliberate instead of unfinished, and it reuses the existing card component unchanged.

**How sample work is presented.** (a) Visible Concept chip and no outbound links; (b) silently mixed in
with the real project; (c) only the real project, with a "more coming" state. Chosen: **a** — the
layout still exercises five projects (the growth case the owner asked to see) without claiming work
that did not ship.

**Sharing cards.** (a) Rasterised at build from an SVG template (`@resvg/resvg-js`); (b) PNGs rendered
once and committed; (c) a runtime OG endpoint. Chosen: **a** — deterministic and offline, regenerated
whenever copy changes, and the output is a static file any crawler can fetch. (b) drifts silently the
first time a title changes; (c) adds a runtime dependency for bytes that never change between builds.

## Decisions

**D1. The grid stays one card component; the featured rule is CSS.** `ProjectGrid` renders the same
`ProjectCard` for every entry and marks the first child to span two columns at `sm` and up. No variant
component, no per-project `featured` flag — display order is the data array's order, and `alpha` is
first.

**D2. `ProjectsSection.vue` is the only composition of heading + grid + link.**
`ProjectsView` renders `<ProjectsSection />`. The component takes `limit?: number`; when set it slices
the list and renders a `View all projects` link. The home plan mounts `<ProjectsSection :limit="3" />`
without changing the component. Tests for the capped mode land with the home plan, because nothing
mounts it capped yet.

**D3. `Project` gains optional fields, not required ones.**

```ts
export interface Project {
  slug: ProjectSlug
  year: number
  stack: string[]
  status: 'shipped' | 'concept'
  cover?: string            // 16:9, /projects/<slug>/cover.webp
  screenshots?: string[]    // 16:9, /projects/<slug>/shot-01.webp
  links?: { source?: string; download?: string }
}
```

`ProjectSlug` moves from an inline union to `src/types/index.ts`. `cover` and `screenshots` are optional
so a project can ship before its captures exist; `links` is optional so a concept has no buttons at all.

**D4. Missing art is a component, not a committed asset.** `ProjectArt.vue` takes
`{ title, caption?, src? }` and renders `<img>` when `src` is present, otherwise a neutral 16:9 frame
built in CSS/SVG from tokens: the project title, the optional caption, and a visible
`projects.placeholder` label. No placeholder image files are committed — a frame that says
"placeholder" cannot be mistaken for a capture, and there is nothing to keep in sync when real art
lands (drop a path into `cover`/`screenshots` and the frame disappears).

**D5. Concept is a visible chip, not a footnote.** `status: 'concept'` renders a chip next to the role on
the project page and in the card's meta row, from `t('projects.concept')`. A concept project renders no
Source/Download buttons; its `links` field is simply absent.

**D6. Screenshots are a two-up grid with captions from the locale files.** The detail page renders a
`Screenshots` section below the highlights: `grid sm:grid-cols-2`, each tile a `<figure>` holding
`ProjectArt` and a `<figcaption>`. Captions live at `projects.items.<slug>.shots: string[]` and are
zipped by index with `screenshots ?? []`; a missing caption falls back to the project title. Alt text is
`title — caption` when a real image exists and `title — caption — placeholder` for a frame, so a screen
reader never hears "screenshot".

The grid always has content: the tile count is `Math.max(shots.length, screenshots.length, 2)`, so a
project with no captures yet shows a two-up grid of labelled frames whose captions name the shots the
project *will* have. The frames are visibly placeholders, which keeps the claim honest and keeps the
layout from collapsing to a heading with nothing under it. No fixed count is baked in — a project with
five captures renders five tiles.

**D7. Sharing cards are generated at build by `scripts/gen-og.ts`, from the pages themselves.** The
script walks the emitted `dist/**/*.html` (same source of truth as the sitemap, 404s excluded), and for
each page reads exactly three things out of the HTML: `<title>`, `<meta property="og:image:alt">` (the
subtitle line — see D9) and `<meta property="og:url">` (the page's own URL). It renders a template from
`scripts/og/template.ts` — title, subtitle, a per-route accent band, the site mark — and rasterises it
with `@resvg/resvg-js` (devDependency) to `dist/og/<path>.png` at 1200×630.

Reading the HTML instead of importing `src/data/projects.ts` and the locale files is what makes Spanish
pages free: the card is built from the copy the page actually ships, so it cannot drift, and the script
needs no translation knowledge at all. The template draws no cover image (D7a).

**D7a. The card is typographic, not a screenshot.** No screenshot or cover is embedded. A 1200×630 card
is seen at ~200px wide in a timeline, where a 16:9 capture is mush, and embedding an image would tie the
build to a raster decoder for WebP/PNG inputs that resvg may not read. Title, subtitle and a colour band
stay legible at every size and are deterministic bytes.

**D8. The OG fonts are committed, not resolved from the system.** `assets/fonts/Inter-Regular.ttf` and
`assets/fonts/Inter-Bold.ttf` (Inter v21, SIL OFL 1.1, `assets/fonts/OFL.txt` committed alongside) are
passed to resvg via `fontFiles` with `loadSystemFonts: false`, because `@fontsource-variable/inter` ships
only `woff2`, which the rasteriser cannot read, and system fonts would make the output differ between the
developer machine and CI. The two files are fetched once during implementation from
`fonts.gstatic.com` (verified reachable and genuine TrueType); the build itself never touches the
network.

**D9. `usePageSeo` emits the image URLs and the card's subtitle; it does not generate anything.** Every
non-404 route gets `og:image` = `${SITE_URL}${ogImagePath(route.path)}`, `og:image:width` 1200,
`og:image:height` 630, `og:image:alt` = the subtitle line the card will draw (project pages:
`role · year · stack`; every other page: the site tagline), plus `twitter:image` and
`twitter:card` = `summary_large_image`. `ogImagePath` lives in `src/seo/og-image.ts` and is imported by
both `usePageSeo` and `gen-og.ts`, so the announced URL and the written file cannot disagree:

```ts
ogImagePath('/')                      // '/og/index.png'
ogImagePath('/es/projects/alpha')     // '/og/es/projects/alpha.png'
```

Absolute URLs are required — crawlers do not resolve relative `og:image`. The page's own metadata is the
whole input to the card, so the card is a rendering of `usePageSeo`'s output, not a second description of
it.

**D9a. The OG step is a build step, not a browser step.** `@playwright/test` is already a devDependency
and could screenshot an HTML card, but CI runs `pnpm build` *before* `pnpm exec playwright install` — a
build that needs Chromium would fail on a clean runner. The pipeline stays Node-only:

```
vue-tsc -b && vite-ssg build && node scripts/gen-sitemap.ts && node scripts/gen-og.ts
```

**D10. Copy rules are part of the deliverable.** No invented numbers, users, downloads, benchmarks or
quotes. A shipped project states what was built and what was hard; a concept states the intended
problem and the approach, present tense, without implying a release. The `// TODO: replace placeholder
copy` markers and the "This write-up is provisional" sentences are deleted, and no replacement sentence
may say the copy is temporary.

**D11. The real project's copy comes from the owner, not from the agent.** `alpha`'s brief (what it is,
what was actually built, the hard part, real links) is a prerequisite recorded in the plan; the plan's
first task is to fail loudly if the brief is still the placeholder. The agent must not invent detail for
the one project that claims to be real.

**D12. Tests pin the honesty rules, not just the rendering.** `e2e/routes.spec.ts` and a new
`e2e/projects.spec.ts` assert: five cards; exactly four Concept chips with alpha unlabelled; no anchor on
a concept card or page; the alpha page keeps Source; every project page renders one `h1`, a screenshots
section, and at least two captioned tiles; every card links to a 200 page; `og:image` is absolute,
`summary_large_image` is set, and every announced image resolves to a PNG.

**D12a. The image test rewrites the origin.** `og:image` is absolute against `SITE_URL`
(`https://ddreamm7-portfolio.vercel.app` by default) while Playwright serves `dist/` on
`http://localhost:4173`. Rewriting the origin to `baseURL` before fetching tests the file that this build
produced; pointing `VITE_SITE_URL` at the preview origin instead would quietly change canonical,
hreflang and the sitemap, which are supposed to be absolute against production.

**D13. Project slugs do not change in this plan.** The real project keeps the slug `alpha` even though its
title and copy are rewritten. A slug change alters prerendered URLs, the sitemap, the hreflang pairs and
every existing spec, and the rename work in plan 05 already touches the sitemap. Content can be corrected
without moving a URL.

**D14. The homepage composition is a separate plan.** Nothing here mounts `ProjectsSection` on the deck.
The component accepts `limit` and `level` so that plan only has to place it; the capped-mode tests land
with the page that uses them.

## What's left to the builder

- The exact copy for all ten locale blocks (five projects × two languages), following D10.
- The two OG fonts and their licence — fetched once from the URLs in D8, then committed.
- The precise composition of the placeholder frame and of the OG template.
- How many screenshots each project will really carry (the grid handles any count; the placeholder state
  shows two).

## Open question for the owner

`alpha` is the real project, but nothing in the repo describes it: the title is literally "Project Alpha",
the copy is a generic Unity prototype paragraph, and the links point at a GitHub profile. Its page cannot
claim to be shipped until the owner supplies the real title, real links (repo or demo), what was actually
built and what was hard. The plan's first task gates on that brief and stops if it is missing; the
placeholder is not to be dressed up as real.

The other four keep their names and premise as **Concept** entries — the layout was designed against five
projects on purpose, and a concept labelled as one is not a false claim.
