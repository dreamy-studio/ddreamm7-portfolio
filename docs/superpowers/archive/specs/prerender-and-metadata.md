# Prerender & Metadata — Design

**Status:** active — plan `03`
**Date:** 2026-12-09
**Repo:** `ddreamm7-portfolio`
**Plan:** `docs/superpowers/plans/03-prerender-and-metadata.md`

## Intent

The site is a client-rendered SPA. The HTML a crawler receives is an empty `<div id="app">`, every
route shares one `<title>` written in `index.html`, there are no social cards, no sitemap, and — because
of the `vercel.json` rewrite — `/anything` answers **200**. The content is only correct after
JavaScript runs, which the document-level promise of a portfolio cannot rely on.

This plan turns the same Vue app into a prerendered static site: real HTML per route, per-route
metadata, one crawlable URL per language, a real 404 status. It changes *how the site is built*, not
what it looks like.

## Goals

1. Every route ships complete HTML — the `h1`, the copy and the footer are in the source before any
   JavaScript executes.
2. Per-route `<title>`, `<meta name="description">`, canonical, Open Graph and Twitter tags, translated.
3. One crawlable URL per language: `/…` (English, `x-default`) and `/es/…`, each declaring `hreflang`
   alternates both ways.
4. `sitemap.xml` and `robots.txt` in the build output, generated from what actually shipped.
5. Unknown paths answer **404**, not 200, and render the site's own 404 page.
6. Plan 02's suite still passes, extended to pin all of the above.

## Non-goals

- `og:image` and real case-study copy — that is plan 04. Cards here are title + description only
  (`twitter:card: summary`, no `og:image`).
- Request-time SSR (a Vercel function). Forty-odd static pages do not need it; prerender is cheaper,
  faster and cache-friendly.
- A locale prefix on the 404 page. One English, `noindex` 404 is enough.
- Sitemap `lastmod` from git history, RSS, JSON-LD beyond a single `Person` node.
- Migrating to Nuxt, or adopting a second router / i18n stack.
- Visual regression, CWV budgets, analytics — plan 05.

## Anti-goals

- Hydration mismatches ("Hydration completed but contains mismatches"). A prerendered page that
  disagrees with its client render is worse than no prerender: it flashes and can double-mount.
- Auto-redirecting `/` from `navigator.language` or `localStorage`. It splits the crawlable root,
  confuses `hreflang`, and adds a history entry.
- Breaking existing URLs. `/projects/alpha` must keep working exactly as it does today; `/es/…` is
  purely additive.
- Two sources of truth for a URL (e.g. a `SITE_URL` constant and a `vercel.json` that disagree).
- Tests that assert 200 for unknown paths, or that pass because a fallback answered.

## Constraints

- Vue 3.5.47, `vue-router` 5.6.1, `vue-i18n` 11.4.26, Vite 8.4.1, Node 26 (`engines: 26.x`),
  pnpm 12.28.0, TypeScript `~6.0.3`.
- `vite-ssg@29.1.0` peers: `vue ^3.2.10`, `vite ^8.0.0-0`, `vue-router ^4.0.1 || ^5.0.4`,
  engines `>=26.0.0` — a clean fit, and it bundles `@unhead/vue@^3.5.5` for document head management.
- Global client state (`useLocale`, `useTheme`, `useAccent`) is module-scope and touches `document`
  / `localStorage` / `matchMedia` at import and first use. Prerendering runs in Node (jsdom), so every
  such access must be guarded or moved behind a browser check.
- `router.scrollBehavior` reads `window.matchMedia` and `document.querySelector`.
- The i18n singleton is created at module scope (`src/i18n/index.ts`). Prerendering renders every route
  in one process, so a single shared locale is a race.
- Existing suite: 6 specs, 55 passed / 7 skipped locally. It asserts 200s and content, not status.

## Decisions

**D1. `vite-ssg`, not a hand-rolled prerender or Nuxt.** Hand-rolling means writing an
`entry-server.ts`, a `vite build --ssr` pass and a render loop; `vite-ssg` is exactly that, maintained,
declares support for Vite 8 and vue-router 5, and ships `@unhead/vue` integration (`useHead` works
with no setup, tags merged per route). Nuxt would be a rewrite for one feature. Rejected:
`vite-plugin-prerender` (unmaintained), `vite-prerender-plugin` (no router awareness).

**D2. Locale is a URL prefix: English at `/`, Spanish at `/es/…`.** This is the recommendation for
multilingual sites on static hosting: one document per language, each indexable, each linkable. A
language toggle that only swaps strings client-side gives search engines exactly one version and makes
deep links unshareable in a language. Concretely: `/projects` and `/es/projects`; `hreflang` points
each at the other, `x-default` → the unprefixed URL.

**D3. The URL is the only source of truth for locale.** `navigator.language` detection and
`localStorage['dreamdev:locale']` stop deciding the language. Visiting `/` always shows English;
`/es/…` always Spanish. Chosen over auto-redirect because a redirect keyed on client state is
invisible to crawlers (they have no `localStorage`), creates a flash, and splits a page's identity.
The cost is that a Spanish-speaking first-time visitor lands in English — one click on the switcher
that is already in the header, and every subsequent link keeps the language. The switcher is the
discovery mechanism; no banner.

**D4. Locale lives in the path via `route.alias`, not duplicated route records.** Each record gets an
alias of its `/es` counterpart, so route **names** are unchanged — `{ name: 'projects' }` in every
existing `<RouterLink>`, `NAV_SECTIONS` and `isNavItemCurrent` keeps working with zero churn. Locale is
read from `route.path`. A `router.beforeEach` re-prefixes in-app navigation that is missing the current
locale's prefix, so no component has to build locale-aware links. Rejected: per-locale duplicate
records (`name: 'projects-es'` breaks every link) and a `:locale?` path param (collides with
`/projects/:slug`).

**D5. i18n becomes a factory: `createI18nInstance(locale)`.** The module-scope singleton is deleted.
`vite-ssg` calls the app factory once per route in one process; a shared `i18n.global.locale` would let
two renders race, and the prerendered Spanish page could come out English. Each app gets its own
instance, created from the locale derived from its route. Components keep using `useI18n()` (context),
which is why `LocaleSwitcher` needs no change beyond its existing call.

**D6. `useLocale()` is derived from the route.** `locale` becomes a computed over the current route's
path; `set()` / `toggle()` navigate to the same path in the other locale. The exported shape
(`{ locale, set, toggle }`) is unchanged, so `LocaleSwitcher.vue` is untouched. `refreshDocumentMeta()`
is deleted: writing `document.title` by hand is exactly what `useHead` now owns.

**D7. `@unhead/vue` is a direct dependency, not a transitive one.** `vite-ssg` depends on it, but pnpm's
strict `node_modules` means importing `@unhead/vue` without declaring it is a broken contract that
happens to work. Declare it, pin the range, import `useHead` / `useSeoMeta` from it.

**D8. Metadata copy lives in the locale files under `seo.*`, with full titles per route.** Not a
`titleTemplate` in code: "Skills — dreamdev" and "Habilidades — dreamdev" are translations, and a
template cannot reorder or reword them. `en.json` / `es.json` gain a `seo` block keyed by route; the
type-checked `MessageSchema` keeps the two files structurally identical.

**D9. Flat HTML output: `ssgOptions.dirStyle: 'flat'`.** Routes become `skills.html`,
`es/skills.html`, `index.html`, `404.html`. Flat — not nested — because `404.html` at the output root is
the file Vercel serves with a 404 status, and because `cleanUrls: true` resolves `/skills` to
`skills.html`. `vercel.json` keeps only `{ "cleanUrls": true, "trailingSlash": false }`; the SPA rewrite
is deleted. Every canonical URL is extensionless and without a trailing slash, matching the router's
paths.

**D10. The 404 is prerendered at `/404` and left unlocalized.** `/404` matches the catch-all route and
renders `NotFoundView`; including it in the prerender list writes `404.html` with the right `<html
lang>`, a `noindex` robots tag and a link home. The in-app catch-all stays for client-side navigation.

**D11. Sitemap and robots are generated post-build by walking `dist/`.** `scripts/gen-sitemap.ts` reads
the emitted `*.html` files, maps them to canonical paths (skipping `404.html`), and writes
`sitemap.xml` + `robots.txt` into `dist/`. Deriving from output rather than a route manifest means the
sitemap cannot list a page that failed to render, and cannot drift from the route table. No `sitemap`
dependency for nine lines of XML.

**D12. Playwright serves `dist/` with a local static server, not `vite preview`.** `vite preview`
answers 200 for unknown paths, which is precisely the behaviour this plan removes — the suite could not
tell the fix from the bug. `scripts/serve-dist.ts` implements the same resolution rules as Vercel
(`/skills` → `skills.html`, unmatched → `404.html` with status 404) so the 404 contract is executable
locally. `webServer.command` changes; nothing else in the config does.

**D13. `SITE_URL` comes from `VITE_SITE_URL`, defaulting to `https://ddreamm7-portfolio.vercel.app`.**
Canonical, `hreflang`, `og:url` and the sitemap must share one base. It is a build-time env var read by
both the app and the sitemap script, with one `resolveSiteUrl()` helper so they cannot disagree.

The rename target is decided, but not applied here: **Vercel project `dreamystudio`**
(`dreamystudio.vercel.app`), **GitHub repo `dreamystudio-portfolio`** under the `dreamy-studio`
account. The names are decoupled on purpose — the Vercel name is a public URL and wants to be short,
the repo name is read in a list of repositories and wants to be explicit. Both were verified
unclaimed (`DEPLOYMENT_NOT_FOUND` / 404) on 2026-12-09.

That rename is **not** this plan's work, and nothing here should pre-empt it beyond keeping the base in
exactly one place: the fallback is the URL that is live *today*, and moving it is an env var plus
redirects from the old host (see the plan's "Domain rename" appendix). Baking in the future name would
break canonical and the sitemap for as long as the old host is the real one.

**D14. JSON-LD is one `Person` node on the home page only.** Name, job title, URL and the existing
social links from `src/data/profile.ts`. Per-route `BreadcrumbList` / `Project` nodes need real content
and URLs that plan 04 supplies; shipping schema for placeholder copy is worse than none.

## Open question, resolved

The plan 02 spec listed the locale-prefix decision as open. D2/D3 settle it: **prefixes, English at the
root, no auto-redirect.** Anything in `archive/` that says otherwise is history.

## What's left to the builder

- Exact Spanish strings for `seo.*` (the plan gives the English and a structural template; translate
  faithfully, do not change `es.json` to fit a test).
- Whether `og:site_name` should read "DreamSpace" (the current `<title>` prefix) or "dreamdev" (the
  `site.title` prefix). The plan uses `site.name`; add the key.
- The exact future hostname is decided: `dreamystudio.vercel.app` (project `dreamystudio`), repo
  `dreamystudio-portfolio`. It arrives as `VITE_SITE_URL` at rename time, so no code change comes
  with it.
