# AGENTS.md

Vue 3 (Composition API + `<script setup>`) + Vite + strict TypeScript single-page, slide-based portfolio. Tailwind CSS v4, GSAP, vue-i18n v11, Catppuccin palette.

## Commands

Use **pnpm** (pinned `pnpm@12.28.0` via `packageManager`; lockfile `9.0`). `pnpm install` requires
pnpm 12 and Node 26 — both pinned in `.mise.toml` (`mise install` on a fresh clone).

- `pnpm dev` — dev server (port 5173)
- `pnpm build` — `vue-tsc -b && vite-ssg build && node scripts/gen-sitemap.ts && node scripts/gen-og.ts`; type-checks, prerenders every route, then emits `sitemap.xml`/`robots.txt` and per-route 1200×630 OG cards. This is the real verification gate.
- `pnpm preview` — serves `dist/` through `scripts/serve-dist.ts` (clean URLs, real 404). Not `vite preview`.
- `pnpm type-check` — `vue-tsc --noEmit`
- `pnpm lint` — ESLint with `--fix`; `pnpm lint:check` — no fix
- `pnpm test:e2e` — builds, then runs Playwright against `pnpm preview` on 4173. Locally that is
  the `desktop` and `mobile` Chromium projects; CI adds `mobile-webkit` (scroll spec only), because
  the bundled WebKit cannot launch on Arch.
- **E2E fixtures:** `e2e/fixtures.ts` pins persisted global state (flavor, accent). Locale is URL-derived, so no locale pin. New specs import `test`/`expect` from it, never from `@playwright/test` directly.

CI (`.github/workflows/ci.yml`) runs `lint:check`, `build` and the Playwright suite on every push
and pull request. Before committing, run `pnpm lint:check`, `pnpm build` and `pnpm test:e2e`.

## Conventions / gotchas

- **Use the `@/` alias** for all src imports (`@/composables/...`, `@/components/...`). Relative imports are not used.
- `verbatimModuleSyntax` is on in `tsconfig.app.json`: type-only imports must use `import type`. TypeScript is strict with `noUnusedLocals`/`noUnusedParameters`.
- ESLint allows unused vars prefixed `_` (`argsIgnorePattern: '^_'`).
- **SSG bootstrap (`src/main.ts`):** app is created with `ViteSSG(...)` (not `createApp`/`mount`). `useTheme()`/`useAccent()` are invoked in the factory and are no-ops outside the browser (`src/composables/isBrowser.ts`). Locale is per-render (factory creates a fresh i18n) and synced from the route. `index.html` keeps a pre-JS default `lang`/`class`/theme-color and the scrollRestoration script — do not remove.
- **i18n schema is type-checked:** `MessageSchema = typeof en` (`src/i18n/types.ts`). `en.json` is the source of truth and `es.json` must stay structurally identical. Any key added/removed requires editing BOTH `en.json` and `es.json` or the build fails.
- **Locale is the URL:** English at `/…`, Spanish at `/es/…` via `route.alias` in `src/router/routes.ts` (`localizedPath`). Never add a `:locale` param or duplicate route names. `useLocale()` reads/writes the URL (`src/i18n/locale-path.ts`); pushing the twin URL of the current alias route needs `force: true` (vue-router treats alias+original as the same location).
- **Theming:** a single `--accent` CSS var (overridden at runtime by `useAccent`) is bound to Tailwind utilities via `@theme inline` in `src/style.css` (`bg-accent`, `text-accent-soft`, etc.). Never hardcode accent colors in components. Runtime state for theme/accent/locale is persisted through `@vueuse/core`.
- **Accent list** lives in `src/data/accents.ts`; the `AccentId` union type is in `src/types/index.ts`. Add/remove accents in both files.
- **Routing:** route table lives in `src/router/routes.ts`. `/` is the one-page deck (`HomeView`) holding hero, about, skills, a capped projects preview (3 cards + "View all"), experience and contact — `meta: { deck: true }` enables `useDeckSnap` (`scroll-snap-type: y proximity` on `<html>` via the `is-deck` class, desktop only, per D3). The only secondary routes are `/projects` and `/projects/:slug` (`meta: { deck: false }`, normal scroll) plus the catch-all 404. To add a route: add it in `src/router/routes.ts` and create a view under `src/views/`. After a client-side navigation focus moves to `<main id="main" tabindex="-1">`.
- **Metadata/SEO:** page head is owned by `usePageSeo()` (called once in `AppLayout`) + `seo.*`/`site.name` keys in the locale files. Never write `document.title` by hand. `<html lang>` is owned by `usePageSeo`. `SITE_URL` comes from `VITE_SITE_URL` (default `https://dreamystudio.vercel.app`) via `src/seo/site.ts`.
- **Analytics:** `src/App.vue` mounts `<Analytics />` and `<SpeedInsights />` from `@vercel/analytics/vue` and `@vercel/speed-insights/vue`; the plain `inject()`/`injectSpeedInsights()` functions have no route support, so client-side navigations would not register as routes. Pageviews are verified with `vercel api "/v1/query/web-analytics/visits/aggregate?projectId=prj_i1CmguEh8FqroHWcjOb1CTiUAk2l&by=route&since=<date>"`; Speed Insights data is dashboard-only on Hobby (its API needs the paid Plus add-on).
- **Deploys:** pushes to `main` deploy production; every other branch gets a preview at `dreamystudio-git-<branch>-dreamy-studio.vercel.app` via the Vercel Git integration (SSO-protected). Use `vercel ls dreamystudio`, `vercel inspect <url>`, `vercel curl <path>` to inspect one.
- **SSR/prerender safety:** anything touching `window`/`document`/`localStorage` at module scope or in `setup()` breaks the build; guard with `isBrowser` or move to `onMounted`. `e2e/hydration.spec.ts` compares prerendered vs hydrated output and is the guard.
- **History mode:** every route has its own prerendered document (`dist/projects.html`, `dist/es/projects.html`, …), so Vercel `cleanUrls` serves `/projects` from it and unknown paths get `404.html` with a real 404 status. No SPA catch-all rewrite is needed — do not re-add one to `vercel.json` (`cleanUrls`/`trailingSlash` only). `scrollBehavior` in `src/router/index.ts` restores saved positions on Back/Forward, scrolls `#hash` targets below the sticky header (measured `--header-h`, `smooth` unless reduced motion), and otherwise resets to top. `index.html` pins `history.scrollRestoration = 'manual'` before any module loads so the browser cannot race the router's restoration — do not remove it. Header/footer links are `<RouterLink>`s; the header highlight comes from `useActiveSection(['hero', 'about', 'skills', 'projects', 'experience', 'contact'])` passed down by `AppLayout`.
- **Scroll reveals:** `useScrollReveal(root, options?)` (GSAP ScrollTrigger.batch on `[data-reveal]`) drives section reveals and respects `prefers-reduced-motion`. Use `data-reveal` on elements that should animate in. Gate GSAP/JS effects behind `useReducedMotion`.
- **Ambient motion:** `useAmbientLoop(isActive, setup)` starts/stops a setup/teardown pair and automatically respects `prefers-reduced-motion`. Use it for looping GSAP tween work when needed.
- **Content/data edits** go in `src/data/*.ts` (`profile.ts`, `projects.ts`, `skills.ts`, `experience.ts`, `accents.ts`) plus the matching locale files — not in components.
- **Projects:** `Project` has `status` (`'shipped' | 'wip' | 'concept'`), optional `cover`/`screenshots`/`links`, and `stack` may be empty. `ProjectArt` renders an honest labeled frame when art is absent — never commit placeholder screenshot/cover images. Anything not shipped carries a visible status chip; a `wip` entry's list is headed "Next steps", not "Highlights". One projects block: `ProjectsSection` (`limit`, `level`) → `ProjectGrid` → `ProjectCard`; add a project by editing `src/data/projects.ts` plus both locale files, never a component.
- **Dark Forest is the owner's next project, not a shipped one.** Its repository is private and empty, so it has no link, no stack and no captures; the copy says only that it has started and what is next. When the repo has content: fill `stack`, add `links.source`, drop in `cover`/`screenshots`, flip `status` to `'shipped'`, and update the two e2e tests that forbid outbound links and require the `wip` chip.
- **Sharing cards:** `usePageSeo` announces `og:image` via `src/seo/og-image.ts`; `scripts/gen-og.ts` writes the matching PNG from the page's own `<title>`, `og:image:alt` and `og:url`. Change a title and the card follows on the next build. Fonts are committed under `assets/fonts/` because resvg cannot read the `woff2` shipped to browsers.
- **Planning docs start at `docs/superpowers/README.md`** — the status board. `plans/` and `specs/` hold live work only; landed plans live under `archive/`. Never execute anything from `archive/`.
- **Design guide:** `docs/design/style-guide.md` is the living Material 3 + Catppuccin guide. Every new component follows it; resolve conflicts by changing the guide and the token/component together.

## Version expectations

Executable config (`package.json`/`pnpm-lock.yaml`) is authoritative: Vite 8, ESLint 10, TypeScript pinned to `~6.0.3`, `pnpm@12.28.0` pinned (also in `.mise.toml`). Node engines: `26.x`.

TypeScript is pinned to 6.0.x. TypeScript 7 (the native compiler) is blocked by
`@typescript-eslint/parser`, which declares typescript >=4.8.4 <6.1.0. Revisit when
typescript-eslint declares TypeScript 7 support. `vue-tsc` is the other blocker: it
imports `typescript/lib/tsc`, a subpath TS 7 no longer exports, so `pnpm build` dies in
`vue-tsc` before type-checking anything. Both packages have to move before TS 7 can be
adopted.