# Dependency Refresh — Design

**Status:** archived — landed in `main`
**Date:** 2026-12-08
**Repo:** `ddreamm7-portfolio`
**Plan:** `docs/superpowers/archive/plans/00-dependency-refresh.md`

## Intent

The repo has drifted behind the ecosystem, and the way it declares versions makes that drift
invisible until it is scary. `pnpm outdated` reports 21 packages behind, four of them majors
(`typescript` 6→7, `vue-router` 4→5, `@vueuse/core` 14→15, `@types/node` 24→26), and every range in
`package.json` is majors-only (`"vue": "^3"`, `"typescript": "^6"`, `"eslint": "^10"`), so a plain
`pnpm update` would silently ride into whatever major appears next.

This plan brings the project to current versions deliberately, one risk class at a time, and pins
the ranges so the next major is a decision rather than an accident.

It runs **before** plan 01 (native scroll nav and routing) resumes: plan 01 adds `vue-router`, which
is one of the majors here, and doing the bump first means that hop is a one-line change instead of
two moving parts at once.

## Goals

1. Every dependency is at its latest published version, or is explicitly pinned back with a written
   reason and a revisit trigger.
2. Ranges are pinned to real versions (`^3.5.47`), not majors (`^3`), for every package.
3. Runtime and types agree: Node 26 in `engines`, `@types/node` 26, `@tsconfig/node26`.
4. pnpm is at the version the lockfile was generated with, and `pnpm install` emits no
   unsupported-engine warning.
5. Each risk class is its own commit, so any single bump can be reverted without unpicking the rest.
6. The site still works: `pnpm lint:check && pnpm build` pass, and the deck, theme, accent and locale
   controls behave in `pnpm dev`.
7. The paused plan-01 branch rebases onto the refreshed `main` cleanly.

## Non-goals

- Automating future bumps (Renovate, Dependabot, `npm-check-updates`). There is no CI yet — the
  Playwright suite that would make automation safe is still plan 02, unwritten. Automation is the
  reward for a safety net, not a substitute.
- Adding any new dependency, including tooling that only reports what `pnpm outdated` already
  reports.
- Migrating to TypeScript 7's project references, the native `tsgo` binary as a separate tool, or
  `oxlint`. TypeScript 7 is evaluated, not adopted by default (D4).
- Migrating to Vue Router's new file-based routing (`vue-router/vite`). The project keeps an
  explicit route table; v5 makes file-based routing *available*, not mandatory.
- Refactoring application code. The only source-file edits allowed are those a compiler error forces.
- Prerendering, metadata, content, analytics changes — plans 03–05.

## Anti-goals

- A single `pnpm up --latest` commit that touches twenty manifests and the lockfile at once, so that
  a failure points at nothing.
- Upgrading `typescript` to 7 because it is the newest, while `pnpm lint:check` and `pnpm build` are
  quietly broken by it.
- Pinning `typescript` back to 6 without writing down why, guaranteeing the same investigation is
  repeated in three months.
- Deleting the paused plan-01 work to get a clean tree.

## Constraints

- **In-flight work exists.** The working tree has plan 01's Task 3 staged and modified (the native
  scroll switch: `SlideStage` deleted, `useSlideNavigation` removed, `HomeView` rewritten). It must
  be committed to a branch before anything here starts.
- **No CI, no tests.** The only gate is `pnpm lint:check && pnpm build`, plus manual checks against
  `pnpm dev`. A dependency that changes runtime behaviour without changing types will only be caught
  by the manual checklist.
- **pnpm is mise-managed** (`~/.local/share/mise/installs/pnpm/latest/pnpm`); there is no corepack.
  The `packageManager` field is advisory on this machine, so the local pnpm must be changed through
  mise or `pnpm self-update`.
- **Node is mise-managed at v26.14.0**, while `engines` says `24.x` — `pnpm install` already warns
  about this today.
- pnpm lockfile format is `9.0` under pnpm 11; pnpm 12 may rewrite it, which is why it gets its own
  commit.
- `pnpm build` is `vue-tsc -b && vite build`. `vue-tsc` is the risk surface for any TypeScript
  change, not `tsc` itself.

## What the registry actually says

Measured on 2026-12-08, not assumed:

| Package | Installed | Latest | Class |
|---|---|---|---|
| `typescript` | 6.0.3 | **7.0.2** | major, gated (D4) |
| `vue-router` | 4.6.5 | **5.6.1** | major, safe (D7) |
| `@vueuse/core` | 14.3.0 | **15.1.0** | major, low risk (D6) |
| `@types/node` | 24.13.3 | **26.6.11** | major, follows Node (D5) |
| `vite` | 8.1.5 | 8.4.x | minor |
| `vue` | 3.5.40 | 3.5.47 | patch |
| `vue-tsc` | 3.3.7 | 3.4.1 | minor |
| `eslint` | 10.7.0 | 10.16.0 | minor |
| `eslint-plugin-vue` | 10.10.0 | 10.13.0 | minor |
| `@vitejs/plugin-vue` | 6.0.8 | 6.1.1 | minor |
| `tailwindcss`, `@tailwindcss/vite` | 4.3.3 | 4.3.5 | patch |
| `vue-i18n` | 11.4.7 | 11.4.27 | patch |
| `gsap` | 3.15.0 | 3.15.1 | patch |
| `@vercel/speed-insights` | 2.0.0 | 2.1.1 | minor |
| `@vercel/analytics` | 2.0.0 | 2.0.1 | patch |
| `@fontsource-variable/*` | 5.3.0 | 5.3.1 | patch |
| `@vue/eslint-config-typescript` | ^14 | 14.9.0 | range fix |
| `@vue/tsconfig` | ^0 | 0.9.1 | range fix |
| `@tsconfig/node24` | 24.0.4 | — | replaced by `@tsconfig/node26` 26.0.2 |
| pnpm | 11.22.0 | **12.28.0** | toolchain major |

Two facts decide the shape of this plan:

**TypeScript 7 is not a drop-in.** `typescript@7.0.2` is the native (Go) compiler: its `exports` map
exposes only `./lib/version.cjs` plus `./unstable/*`, and the upstream status table lists the legacy
compiler API as **"not ready"**. `vue-tsc` drives `tsc` through that API. Meanwhile the lint stack is
blocked independently: `@typescript-eslint/parser@8.75.0` declares
`typescript: ">=4.8.4 <6.1.0"`, and `@vue/eslint-config-typescript` depends on `typescript-eslint`.
So TS 7 has **two** gates to clear, and "it type-checks" is not enough — linting must survive too.

**The other majors are cheap.** Vue Router 5 is a transition release that merges
`unplugin-vue-router` into core; its migration guide states plainly that v4 users without file-based
routing have no breaking changes. VueUse 15's breaking changes (drop `templateRef`, drop Node 20,
timer options replaced by `scheduler`, `useThrottleFn` default `trailing: true`) touch nothing this
project imports — it uses only `useReducedMotion`, `useMediaQuery`, `useEventListener`,
`useElementSize`.

## Decisions

**D1. Phased manual refresh, one risk class per commit.** Toolchain → patch/minor → VueUse → Vue
Router → TypeScript verdict. Not a single blanket upgrade, because a 21-package commit cannot be
diagnosed when the build breaks. Rejected: automation (no CI to justify it yet, non-goal), and
toolchain-first rewrites (largest blast radius first is the wrong order when the compile path itself
is the risky part).

**D2. Ranges are pinned to `^<major>.<minor>.<patch>` for every package.** Majors-only ranges are the
actual defect: they make `pnpm update` a wildcard. This is enforced by using `pnpm up <pkg>@latest`
per package, which rewrites the range to a full caret version.

**D3. Order is fixed and sequenced by dependency, not by size.** pnpm first (lockfile churn isolated),
then patches/minors (a clean baseline), then the two cheap majors, then the TypeScript verdict last
(it is the only step that can legitimately end in "no"). Node/types move with the toolchain step so
`@types/node` never describes a runtime that is not being used.

**D4. TypeScript 7 is attempted, then gated on both `pnpm build` and `pnpm lint:check`.** Adopt it only
if `vue-tsc -b` and ESLint both pass on the unchanged source tree. If either fails, pin
`typescript@~6.0.3`, and record the blocker in `AGENTS.md` with the exact unmet peer
(`@typescript-eslint/parser`'s `<6.1.0`) plus a revisit trigger ("when typescript-eslint declares
TypeScript 7 support"). Do not leave TS 7 installed with a warning; do not silently stay on 6.

**D5. Node floor moves to `26.x`.** v26 is Active LTS (LTS 2026-10-28, maintenance until 2027-10-20);
v24 entered maintenance on 2026-10-20. The developer machine already runs 26.14.0, so `engines: "24.x"`
is describing a runtime nobody uses. `@types/node` 26 and `@tsconfig/node26` follow. `engines` is set
to `26.x`, not `>=26`, matching the repo's existing style.

**D6. `@vueuse/core` 15 is a straightforward bump.** Its breaking changes are checked one by one
against actual imports in the Review Focus. `useTemplateRef` in this codebase is Vue's own (3.5), not
VueUse's removed `templateRef`, and the timer-option removal affects nothing here.

**D7. `vue-router` 4 → 5 is a version bump only.** No API changes, no file-based routing adoption, no
route-table rewrite. The one thing to watch is `@vercel/analytics@2.0.1`, which still declares
`vue-router: ^4` as an optional peer: no install conflict, but its route-aware pageviews are untested
against v5, so the manual checklist includes a pageview/track call check.

**D8. `pnpm@12.28.0` is adopted through mise, with the lockfile regenerated in its own commit.**
`packageManager` stays the source of truth in `package.json`; the local binary is changed with
`mise use -g pnpm@12.28.0` because there is no corepack on this machine. If pnpm 12 blocks lifecycle
scripts, `pnpm approve-builds` records the approval rather than `--ignore-scripts` being sprinkled
through the plan.

**D9. No dependency is added or removed except `@tsconfig/node24` → `@tsconfig/node26`.** Swapping a
`tsconfig` base is a rename, not a new capability.

**D10. Every task's gate is `pnpm lint:check && pnpm build`, plus the manual checklist in `pnpm dev`.**
Types and lint cannot see a scroll-snap that stopped snapping or a theme that stopped applying. Until
plan 02 lands the Playwright suite, the human eye is part of the gate.

**D11. `ignoreDeprecations: "6.0"` in both tsconfigs is removed as part of the TypeScript verdict.**
It exists to silence TS 6 deprecations during migration; under TS 7 it is either meaningless or an
error, and leaving it is a landmine for the next person.

**D12. The paused plan-01 work is committed to `feat/native-scroll-nav` before any bump.** Mixed into a
dependency commit, its intent is unrecoverable from history and its revert impossible. After this plan
lands, that branch rebases onto `main`; `package.json` and `pnpm-lock.yaml` conflicts are resolved by
taking `main`'s copy and re-running `pnpm install`.

## Review Focus

1. **The TS 7 verdict is evidence, not opinion.** The task must record the actual failure output (or
   the actual passing `vue-tsc` output) and the decision must follow from it. "It seemed fine" is a
   failed step.
2. **Lint is part of the TypeScript gate.** `@typescript-eslint` caps TypeScript at `<6.1.0`; a plan
   that checks only `pnpm build` can ship a green build and a broken `pnpm lint:check`.
3. **Majors-only ranges are gone.** After the plan, `grep '"\\^[0-9]\+"' package.json` must return
   nothing — `"vue": "^3"` and `"@vue/tsconfig": "^0"` are the defects being fixed, not incidental.
4. **The rebase does not resurrect the lockfile.** A plan-01 rebase that resolves `pnpm-lock.yaml` by
   hand, or by keeping the feature branch's copy, reintroduces every version this plan removed.
5. **Nothing else rode along.** No route changes, no style changes, no refactors to make a compiler
   error disappear. If source had to change, the diff says exactly which line and why.
