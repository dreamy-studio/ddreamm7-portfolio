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

1. One real project — **Dark Forest**, in development — presented as such: no outbound link while its
   repository is private and empty, no claim of shipped work. The other four are labelled **Concept**.
   Nothing on the site carries an outbound project link yet.
2. A reusable projects block: featured-first grid, capped by an optional `limit`, followed by a
   "View all projects" link when capped. `/projects` uses the full list; the home plan will use a cap.
3. A project page worth landing on: cover, role/year/stack, write-up, highlights or next steps, and a
   two-up screenshot grid with captions.
4. A 1200×630 sharing card for every prerendered route, generated at build from the page's own title and
   subtitle — no runtime service, no external host, no embedded screenshot.
5. Copy for all five projects in both languages, with no sentence that admits it is placeholder and no
   sentence that describes work which does not exist.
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
- Concept or in-development entries that look identical to shipped work, or links that 404 (a private
  repository URL is a 404 to every visitor).
- Two implementations of the project grid (one for the route, one for home).
- A runtime OG endpoint, a third-party image service, or any build step that reaches the network.
- Per-locale cover art — one image set serves both languages.
- Copy that invents users, downloads, benchmarks, outcomes, engines or a genre the owner never named.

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

**How sample work is presented.** (a) A status chip on everything that has not shipped, and no outbound
links while nothing is public; (b) silently mixed in with real work; (c) only completed work, with a "more
coming" state. Chosen: **a** — the layout still exercises five projects (the growth case the owner asked to
see) without claiming work that does not exist. Today that means one "In development" entry and four
"Concept" entries, with zero outbound links on the site.

**Sharing cards.** (a) Rasterised at build from an SVG template (`@resvg/resvg-js`); (b) PNGs rendered
once and committed; (c) a runtime OG endpoint. Chosen: **a** — deterministic and offline, regenerated
whenever copy changes, and the output is a static file any crawler can fetch. (b) drifts silently the
first time a title changes; (c) adds a runtime dependency for bytes that never change between builds.

## Decisions

**D1. The grid stays one card component; the featured rule is positional.** `ProjectGrid` renders the same
`ProjectCard` for every entry and passes `featured` to the first one, which spans two columns at `sm` and
up. No variant component and no per-project `featured` flag in the data — display order is the array's
order, and Dark Forest is first.

**D2. `ProjectsSection.vue` is the only composition of heading + grid + link.**
`ProjectsView` renders `<ProjectsSection />`. The component takes `limit?: number`; when set it slices
the list and renders a `View all projects` link. The home plan mounts `<ProjectsSection :limit="3" />`
without changing the component. Tests for the capped mode land with the home plan, because nothing
mounts it capped yet.

**D3. `Project` gains a status and optional fields.**

```ts
export interface Project {
  slug: ProjectSlug
  year: number
  stack: string[]                    // may be empty: an unknown stack is not a made-up one
  status: 'shipped' | 'wip' | 'concept'
  cover?: string            // 16:9, /projects/<slug>/cover.webp
  screenshots?: string[]    // 16:9, /projects/<slug>/shot-01.webp
  links?: { source?: string; download?: string }
}
```

`ProjectSlug` moves from an inline union to `src/types/index.ts`. `cover` and `screenshots` are optional
so a project can exist before its captures do; `links` is optional so an entry with no public home has no
buttons at all. Only Dark Forest is `'wip'`; nothing is `'shipped'` yet, and the type keeps the value so
the day something does ship, nothing has to be restructured.

**D4. Missing art is a component, not a committed asset.** `ProjectArt.vue` takes
`{ title, caption?, src? }` and renders `<img>` when `src` is present, otherwise a neutral 16:9 frame
built in CSS/SVG from tokens: the project title, the optional caption, and a visible
`projects.placeholder` label. No placeholder image files are committed — a frame that says
"placeholder" cannot be mistaken for a capture, and there is nothing to keep in sync when real art
lands (drop a path into `cover`/`screenshots` and the frame disappears).

**D5. Status is a visible chip, not a footnote.** Any status other than `'shipped'` renders a chip next to
the role on the project page and in the card's meta row, from `projects.status.<status>`
(`wip` → "In development" / "En desarrollo", `concept` → "Concept" / "Concepto"). Which slot the chip
fills is data, not markup: `status` drives it, so shipping Dark Forest later is a one-word edit. An entry
with no `links` renders no Source/Download buttons at all.

**D5a. A `wip` entry is written in terms of what is next, not what was done.** The overview says the
project has started and what it is meant to be; the list under the write-up comes from
`projects.detail.nextSteps` ("Next steps") instead of `projects.detail.highlights` ("Highlights"), so no
bullet claims completed work. Today Dark Forest's next steps are honest and generic — set up the
repository, pick the engine and scope a first playable — because those are the only facts the owner has
supplied. It has no `stack` (the engine is not chosen yet) and the Stack block is hidden when the array is
empty. The card's and page's subtitle line joins only the parts that exist (`role · year`, `role · year ·
stack`), so an empty stack cannot produce a dangling separator.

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
each page reads exactly four things out of the HTML: `<title>`, `<meta property="og:image:alt">` (the
subtitle line — see D9), `<meta property="og:url">` (the page's own URL) and
`<meta property="og:site_name">` (the footer mark). It renders a template from `scripts/og/template.ts` —
title, subtitle, a per-route accent band, the site name — and rasterises it with `@resvg/resvg-js`
(devDependency) to `dist/og/<path>.png` at 1200×630.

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
ogImagePath('/')                            // '/og/index.png'
ogImagePath('/es/projects/dark-forest')     // '/og/es/projects/dark-forest.png'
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
quotes, and no invented engine, genre or platform. A `wip` entry states that the project has started, what
it is meant to be, and what happens next; a concept states the intended problem and the approach, present
tense, without implying a release. The `// TODO: replace placeholder copy` markers and the "This write-up
is provisional" sentences are deleted, and no replacement sentence may say the copy is temporary.

**D11. No project copy may exceed what the owner supplied.** The only facts about Dark Forest are that it
is a game, that its repository (`github.com/dreamy-studio/dark-forest`) exists, is private and is empty,
and that it is the next project. A private repository URL 404s for every visitor, so it is not linked; an
empty repository has no stack, screenshots or history, so none is described. The agent writes the copy
from those facts alone and leaves a noted seam — `links`, `stack`, `cover`, `screenshots` are all optional
precisely so the entry can gain them the day they exist, without a rewrite.

**D12. Tests pin the honesty rules, not just the rendering.** `e2e/routes.spec.ts` and a new
`e2e/projects.spec.ts` assert: five cards; exactly one "In development" chip (Dark Forest) and four
"Concept" chips; no outbound `href` anywhere in the projects area — card or detail page — while every
entry is private or conceptual; every project page renders one `h1`, a screenshots section, and at least
two captioned tiles; the `wip` page shows "Next steps" and not "Highlights"; every card link resolves;
`og:image` is absolute, `summary_large_image` is set, and every announced image resolves to a PNG.

**D12a. The image test rewrites the origin.** `og:image` is absolute against `SITE_URL`
(`https://ddreamm7-portfolio.vercel.app` by default) while Playwright serves `dist/` on
`http://localhost:4173`. Rewriting the origin to `baseURL` before fetching tests the file that this build
produced; pointing `VITE_SITE_URL` at the preview origin instead would quietly change canonical,
hreflang and the sitemap, which are supposed to be absolute against production.

**D13. The slug becomes `dark-forest` now.** `alpha` was never a name for anything — it is an unused
placeholder whose URL has been live for a week on a site nobody has linked to. Renaming it is cheapest
today and expensive after plan 05's rename/resubmit; leaving a `dark-forest` project at `/projects/alpha`
would be a small lie in every shared link forever. The five spec files that hardcode `/projects/alpha` are
updated in the same commit. No redirect is added: there is nothing to preserve.

**D14. The homepage composition is a separate plan.** Nothing here mounts `ProjectsSection` on the deck.
The component accepts `limit` and `level` so that plan only has to place it; the capped-mode tests land
with the page that uses them.

## What's left to the builder

- The exact copy for all ten locale blocks (five projects × two languages), following D10/D11.
- The two OG fonts and their licence — fetched once from the URLs in D8, then committed.
- The precise composition of the placeholder frame and of the OG template.
- How many screenshots each project really carries (the grid handles any count; the placeholder state shows
  two).

## Known seam (not an open question)

Dark Forest is the project the owner is starting next. Everything about it beyond "a game, private repo,
next up" is unknown, so the page describes exactly that and nothing more. When the repository has content:
set `stack`, add `links.source`, drop in a `cover` and `screenshots`, and change `status` to `'shipped'` —
the components render all of it without further work, and the two e2e tests that forbid outbound links and
require the "In development" chip are the ones to update alongside the data.

The other four keep their names and premise as **Concept** entries — the layout was designed against five
projects on purpose, and a concept labelled as one is not a false claim.
