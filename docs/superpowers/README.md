# Plans

The single entry point for planning docs in this repo. A fresh session, a subagent, or a worktree
should be able to start here and know what to do next without being told.

## Layout

```
docs/superpowers/
├── README.md      ← you are here; the status board
├── specs/         ← the "why": one design doc per plan, decisions numbered
├── plans/         ← the "what": ordered, task-by-task implementation plans
└── archive/       ← plans that landed; kept for history, not for execution
```

Rules:

1. **`NN-` is execution order, not a date.** The prefix encodes the dependency chain. Dates live in
   git history and in the table below.
   **`00-` is preflight**: work that must land before any numbered plan, and before a `planned` plan
   is what "next" means. One `00` at a time. It exists so a prerequisite that arrives after a plan is
   already in flight does not force a renumber of that in-flight plan.
2. **One spec, one plan, same stem.** `specs/prerender-and-metadata.md` pairs with
   `plans/03-prerender-and-metadata.md`. A plan never argues from a spec that isn't there.
3. **Archive on completion.** `git mv plans/NN-….md archive/`, flip the row. The active list stays
   short; the history stays intact.
4. **`AGENTS.md` points at this README, never at a filename** — so nothing rots when a plan moves.

## Status

| # | Plan | Spec | Status | Depends on | Size |
|---|---|---|---|---|---|
| 00 | [Dependency refresh](plans/00-dependency-refresh.md) | [spec](specs/dependency-refresh.md) | `done` — all 7 tasks landed on `chore/dependency-refresh` | — | 8 tasks |
| 01 | [Native scroll nav & routing](plans/01-native-scroll-nav-and-routing.md) | [spec](specs/native-scroll-nav-and-routing.md) | `paused` (mid-Task-3, work parked on `feat/native-scroll-nav`; rebases onto the refreshed `main` — TS pinned to 6.0.x, see plan 00 Task 5) | 00 | 10 tasks |
| 02 | [Quality gates (Playwright)](plans/02-quality-gates-playwright.md) | [spec](specs/quality-gates-playwright.md) | `planned` | 01 | 8 tasks |

Planned, not yet written — see the notes at the bottom:

| # | Plan | Depends on | Size |
|---|---|---|---|
| 03 | Prerender & metadata (vite-ssg, `@unhead/vue`, sitemap, hreflang) | 01, 04 (OG art) | 2–3 days |
| 04 | Content & assets (real case studies, covers, OG cards) | 01 | content-paced |
| 05 | Ops (route-aware analytics, CWV, preview deploys, 404) | 03 | ~half day |

Execution order note: **03 needs 04's covers to be worth shipping.** Either 04 runs first, or 03
ships with title-only OG cards and gets upgraded afterwards.

Sequencing note: **00 runs before 01 resumes.** Plan 01 is paused mid-Task-3 with uncommitted work,
and it is the plan that adds `vue-router` — one of the four majors in 00. Doing the bump first makes
that hop a one-line change; 00's Task 0 parks the paused work on `feat/native-scroll-nav` and Task 7
rebases it. 02 stays dependent on 01.

## Start here

Give a fresh agent this, and only this:

```
Read these first, in this order:
1. docs/superpowers/README.md            (status board — if a `00-` plan is `planned`, run it first;
                                          otherwise pick the lowest-numbered `planned` plan)
2. docs/superpowers/specs/<stem>.md      (the why; decisions D1–Dn)
3. docs/superpowers/plans/NN-<stem>.md   (the what; implement tasks in order)

Use the executing-plans skill and implement the tasks in order, in place,
on a branch named after the plan.

Contract:
- One commit per task, with the message from the task block.
- Gate every task on the gate the plan states (default: `pnpm lint:check && pnpm build`).
  Never report a task complete without it passing; paste the tail of the output.
- Run the task's manual checks against `pnpm dev`, and say what you observed.
- Stop and report at any checkpoint the plan marks.
- No scope beyond the plan.
- If a step contradicts the code you find, stop and ask. Do not improvise.
```

For deeper isolation use `subagent-driven-development`: dispatch one subagent per task, giving it
only that task's block plus the plan's **Interfaces** section and the spec path.

## Planned, not yet written

- **03 Prerender & metadata.** `vite-ssg` with `ssgOptions.dirStyle: 'nested'` prerenders the
  vue-router routes; `@unhead/vue`'s `useHead()` emits per-route title/description/OG/canonical into
  the static HTML; add `sitemap.xml`, `robots.txt`, JSON-LD, a real 404 status, and drop the
  `vercel.json` SPA rewrite. Open decision: `/en/…` and `/es/…` locale prefixes + `hreflang`, or a
  single-locale prerender with client-side swap.
- **04 Content & assets.** Replace the five `TODO: replace placeholder copy` blocks in
  `src/i18n/locales/{en,es}.json` with real case studies, plus real covers (16:9) and 1200×630 OG
  cards per project. Prerendered pages with placeholder prose unfurl badly, so this gates 03's value.
- **05 Ops.** `@vercel/analytics` currently reports a single page; after 03 it needs route-aware
  pageviews, per-route Core Web Vitals, and whatever 404 handling Vercel needs once prerender
  replaces the rewrite.
