# Plans

The single source of truth for what is planned, what is in flight, and what already shipped.
A fresh session, a subagent, or a worktree starts here and knows what to do next without asking.

## Where things live

```
docs/superpowers/
├── README.md      ← you are here: status board + how to run a plan
├── plans/         ← LIVE plans only (empty = nothing queued)
├── specs/         ← specs for LIVE plans only (empty = nothing queued)
└── archive/
    ├── plans/     ← plans that landed; history, never execute these
    └── specs/     ← the decision record behind those plans
```

**The rule: if a file is in `plans/` or `specs/`, it is live. Anything under `archive/` is
finished** — readable for history and the reasoning behind a decision, never for execution.

Both folders are live again: plan 04 is in flight (`plans/04-content-and-assets.md` +
`specs/content-and-assets.md`).

## Where the project stands

Live site: Vue 3 + vite-ssg prerendered static site, history mode, six routes plus a catch-all 404, in English (`/…`) and Spanish (`/es/…`).

| Area | State |
|---|---|
| Deck + scroll | Native document scroll, GSAP reveals, desktop-only proximity snap. No scroll hijacking. |
| Routing | `/`, `/skills`, `/projects`, `/projects/:slug`, `/experience`, `/contact`, in-place 404. Spanish mirrors via route aliases (`/es/…`); locale is URL-derived. |
| Prerender/SEO | `vite-ssg` emits one HTML per route per locale; per-route translated titles/descriptions/canonical/hreflang/OG, `sitemap.xml`, `robots.txt`, real 404 status. The 404 is `noindex` and carries no canonical, hreflang or `og:url`. |
| Theming | Catppuccin flavors, runtime accent — persisted, applied before mount. |
| Tests | Playwright specs covering routes, history, scroll, i18n, hydration, metadata/SEO. |
| CI | `.github/workflows/ci.yml`: lint → build → Playwright on every push to `main` and every PR. |
| **Not done** | Route-aware analytics, real case-study copy/covers/OG images (plan 04), ops/rename (plan 05). |

Known gaps that the roadmap below exists to close:

- Five `TODO: replace placeholder copy` blocks remain in each of `src/i18n/locales/{en,es}.json`,
  and project covers are placeholders. Plan 04 closes both, and adds the per-route sharing cards.
- Nothing on the site is presented as shipped work yet: `dark-forest` is the project being started next
  (`github.com/dreamy-studio/dark-forest`, private and empty), and the other four entries are concepts.
- `@vercel/analytics` is mounted once from the app shell; client-side route changes do not register as
  pageviews, even though every route now has its own prerendered document. Route-aware analytics is
  still to do.

## Landed

| # | Plan | Delivered | Merged |
|---|---|---|---|
| 00 | [Dependency refresh](archive/plans/00-dependency-refresh.md) · [spec](archive/specs/dependency-refresh.md) | pnpm 12.28.0, Node 26 (`.mise.toml`), pinned ranges, VueUse 15, vue-router 5, TypeScript held at `~6.0.3` with the reason documented in `AGENTS.md` | `main` |
| 01 | [Native scroll nav & routing](archive/plans/01-native-scroll-nav-and-routing.md) · [spec](archive/specs/native-scroll-nav-and-routing.md) | Router shell, deck on `/`, four content routes, project detail page, history restore, focus management | `main` |
| 02 | [Quality gates (Playwright)](archive/plans/02-quality-gates-playwright.md) · [spec](archive/specs/quality-gates-playwright.md) | Six Playwright specs, pinned-state fixture, CI workflow. WebKit runs in CI only (D2) — its bundle links against libs Arch does not ship | `main`, CI green |
| 03 | [Prerender & metadata](archive/plans/03-prerender-and-metadata.md) · [spec](archive/specs/prerender-and-metadata.md) | vite-ssg prerender (22 HTML files), URL-locale (`/` en, `/es/…` es via aliases), per-route translated metadata + JSON-LD, real 404, sitemap/robots, static preview server | `main` (CI green, PR #5) |

## In flight

| # | Plan | Spec | Scope |
|---|---|---|---|
| 04 | [Content & assets](plans/04-content-and-assets.md) | [spec](specs/content-and-assets.md) | Dark Forest (the next project, private repo — "In development", no invented detail, no dead links) + four labelled concepts, featured-first reusable projects section, screenshot grid, honest placeholder art, per-route 1200×630 sharing cards generated at build |

## Next — not yet written

| # | Plan | Why | Depends on |
|---|---|---|---|
| 05 | Ops | Route-aware pageviews, per-route Core Web Vitals, preview deploys, and the **rename** — repo → `dreamystudio-portfolio`, Vercel project → `dreamystudio` (`dreamystudio.vercel.app`), `VITE_SITE_URL`, sitemap resubmit, custom domain decision. Names are decided and verified unclaimed; see the appendix in plan 03. | 03, 04 |
| — | Home composition | The home deck still shows only `hero` and `about`; the other sections are reachable only by URL. Plan 04 ships `ProjectsSection` with `limit`/`level` so this plan only has to place it, not build it. | 04 |

## Conventions

1. **`NN-` is execution order, not a date.** Dates live in git history. **`00-` is preflight**: work
   that must land before any numbered plan. One `00` at a time, so a late-arriving prerequisite does
   not force a renumber of an in-flight plan.
2. **One spec, one plan, same stem.** `specs/<stem>.md` pairs with `plans/NN-<stem>.md` (moved under `archive/` on completion). A plan never argues from a spec that is not there.
3. **Archive on completion.** `git mv plans/NN-….md archive/plans/` and
   `git mv specs/<stem>.md archive/specs/`, then update the rows above. The live folders stay short.
4. **`AGENTS.md` points at this README, never at a filename**, so nothing rots when a plan moves.

## Start here

Hand a fresh agent this, and only this:

```
Read, in this order:
1. docs/superpowers/README.md            (status board — if plans/ is empty, there is no work queued;
                                          do not invent one)
2. docs/superpowers/specs/<stem>.md      (the why; decisions D1–Dn)
3. docs/superpowers/plans/NN-<stem>.md   (the what; implement tasks in order)

Use the executing-plans skill and implement the tasks in order, in place, on a
branch named after the plan.

Contract:
- One commit per task, with the message from the task block.
- Gate every task on the gate the plan states. The repo default is
  `pnpm lint:check && pnpm build`; since plan 02 it also includes `pnpm test:e2e`
  (which builds before it tests — never run bare `playwright test`, it tests a
  stale dist/). Paste the tail of the output.
- Run the task's manual checks against `pnpm dev`, and say what you observed.
- Stop and report at any checkpoint the plan marks.
- No scope beyond the plan.
- If a step contradicts the code you find, stop and ask. Do not improvise.
- Merge fast-forward only, one commit per task. Archive the plan and flip the
  rows above in the merging commit.
```

For deeper isolation use `subagent-driven-development`: dispatch one subagent per task, giving it
only that task's block plus the plan's **Interfaces** section and the spec path.
