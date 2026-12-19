# Ops Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or
> superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Rename the repo and the Vercel project to `dreamystudio` (`dreamystudio.vercel.app`), move the
base URL to the new host, make Web Analytics record pageviews by route, make Speed Insights tag each
Core Web Vitals sample with the route, and verify the already-working preview deploys against the new
name.

**Architecture:** The rename is infrastructure (GitHub rename, Vercel project rename, one env var) plus
one fallback constant and the written record; analytics is a swap of the two `inject()` calls in
`src/App.vue` for the packages' Vue components, which take the route from `useRoute()`. Verification
is split between the local suite (queue and `data-route` guards, stale-host guards) and the deployed
site (Web Analytics API by `route`, dashboard confirmation for vitals because the API needs a paid
add-on).

**Tech Stack:** Vue 3, vue-router 5, vite-ssg, Playwright, `@vercel/analytics` 2.0.1,
`@vercel/speed-insights` 2.1.1, Vercel CLI 69.x (authenticated as `dreamy-studio`), `gh` CLI.

**Spec:** `docs/superpowers/specs/ops.md` — read it first; it holds the recon evidence and why the
order is rename → analytics and why no custom domain is in scope.

## Global Constraints

- Gate for every task: `pnpm lint:check && pnpm build && pnpm test:e2e`. Never run bare
  `playwright test` (it tests a stale `dist/`).
- No new runtime dependency. Both Vue component entry points already ship in the installed versions.
- Do not push, merge or rename anything on a remote without the owner's approval at that step. Renames
  are one-way-ish and visible; confirm before Task 1/Task 2.
- Never fabricate command output. The analytics numbers in Task 5 come from the CLI, not from
  assumption.
- Do not touch archived plans (`docs/superpowers/archive/…`) — they keep the old names as history.
- Start on a branch: `git switch -c feat/ops` from `main` at `cc133ff` (or later). The rename steps
  are infra, the rest is code; all commits land on that branch and merge ff-only at the end.
- Hobby plan data windows: **Web Analytics 31 days, Speed Insights 7 days.** Queries outside the
  window return 400, not empty data.
- Speed Insights **API** requires the paid Speed Insights Plus add-on; its CLI query returns
  `payment_required` on this plan. Do not buy anything. The dashboard shows per-route data on Hobby.

## Review Focus

1. **Nothing may still say `ddreamm7`.** `src/seo/site.ts` is the one code location, but the e2e guard
   checks every served page and the sitemap so a stale hardcoded host cannot ship.
2. **`inject()` has no route support.** Reverting to it makes `e2e/analytics.spec.ts` fail — that is the
   teeth-check.
3. **The vendor scripts 404 locally.** The guards observe the queue (`window.vaq`) and the
   `data-route` attribute on the injected script, not a network response.
4. **The prerender pass must survive the components.** `render()` returns `null` and both browser
   calls are guarded, but `pnpm build` (vite-ssg) and `e2e/hydration.spec.ts` are the proof.
5. **Old host.** Verify whether it still resolves right after the rename; record what actually
   happened. Do not assume a 301 exists.

---

### Task 1: Rename the GitHub repository

**Files:** none (remote + local git config only)

- [ ] **Step 1: Confirm the owner and the current name**

Run:
```bash
gh api repos/dreamy-studio/ddreamm7-portfolio --jq '{full_name,id}'
gh api user --jq .login
```
Expected: `full_name` is `dreamy-studio/ddreamm7-portfolio`, `login` is `dreamy-studio`. Note: the local
`origin` URL points at the old owner path `github.com/dreamystudio-dev/ddreamm7-portfolio.git`; it
still resolves through GitHub's redirect, but the rename below sets it to the canonical URL.

- [ ] **Step 2: Ask the owner for the go-ahead, then rename**

```bash
gh repo rename dreamystudio-portfolio -R dreamy-studio/ddreamm7-portfolio --yes
```
Expected: `✓ Renamed repository dreamy-studio/ddreamystudio-portfolio`.

- [ ] **Step 3: Point the local remote at the canonical URL**

```bash
git remote set-url origin https://github.com/dreamy-studio/dreamystudio-portfolio.git
git ls-remote --heads origin | head -3
```
Expected: `main` at the current HEAD `cc133ff` (or later). If the old URL keeps redirecting, that is
fine; the local remote must not be the redirecting one.

- [ ] **Step 4: Confirm the old repo path redirects and Vercel's link is intact**

```bash
gh repo view dreamy-studio/dreamystudio-portfolio --json nameWithOwner,url
curl -sI https://github.com/dreamy-studio/ddreamm7-portfolio | head -3
vercel project inspect ddreamm7-portfolio 2>&1 | grep -i "Git Repository\|Production Branch"
```
Expected: the canonical view succeeds; the old path answers a 301 to the new one; Vercel still lists
the repository (it will show the old name until the next deploy, which is fine — GitHub redirects).
If the Vercel git link is broken after the next push, reconnect with `vercel git connect`.

---

### Task 2: Rename the Vercel project and pin `VITE_SITE_URL`

**Files:** none (Vercel project only) — the code fallback moves in Task 3

- [ ] **Step 1: Record the current state**

```bash
vercel project inspect ddreamm7-portfolio 2>&1 | head -20
vercel api "/v9/projects/prj_i1CmguEh8FqroHWcjOb1CTiUAk2l" | node -e "let d='';process.stdin.on('data',c=>d+=c).on('end',()=>{const j=JSON.parse(d);console.log({name:j.name,webAnalytics:j.webAnalytics,speedInsights:j.speedInsights})})"
vercel env ls --project ddreamm7-portfolio
```
Expected: project name `ddreamm7-portfolio`; both analytics products enabled; **no environment
variables**.

- [ ] **Step 2: Ask the owner for the go-ahead, then rename the project**

There is no CLI rename flag; use the API:
```bash
vercel api -X PATCH "/v9/projects/prj_i1CmguEh8FqroHWcjOb1CTiUAk2l" -F name=dreamystudio
```
Expected: JSON with `"name":"dreamystudio"`. If it fails because the name is taken, **stop** and report;
the dashboard rename is the fallback but will hit the same name conflict.

- [ ] **Step 3: Verify the host moved and the old one**

```bash
vercel project ls
for h in https://dreamystudio.vercel.app https://ddreamm7-portfolio.vercel.app; do
  printf '%s -> ' "$h"; curl -s -o /dev/null -w '%{http_code} %{redirect_url}\n' -m 10 "$h"
done
```
Expected: project `dreamystudio`; `https://dreamystudio.vercel.app` answers **200** (the current
production deployment is re-aliased by the rename). Record what `ddreamm7-portfolio.vercel.app` does:
if it still resolves, note it and move on; if it 404s (`DEPLOYMENT_NOT_FOUND`), that is the expected
release and it is recorded in Task 5. Do not add redirects for a host that may no longer be ours.

- [ ] **Step 4: Set `VITE_SITE_URL` for every environment**

Note: env vars apply to *future* builds, so this does not affect the running production deployment.
```bash
vercel env add VITE_SITE_URL -e production,preview,development \
  --value https://dreamystudio.vercel.app --project dreamystudio -y
vercel env ls --project dreamystudio
```
Expected: `VITE_SITE_URL` listed for Production, Preview and Development. (If `vercel env add` refuses
non-interactive input, use the API `POST /v10/projects/prj_…/env` with
`{key, value, type:"plain", target:["production","preview","development"]}`.)

- [ ] **Step 5: Confirm the project ID is unchanged**

```bash
vercel project inspect dreamystudio 2>&1 | grep -i "ID\|Name"
```
Expected: same ID `prj_i1CmguEh8FqroHWcjOb1CTiUAk2l` — the analytics queries in Task 5 depend on it.

---

### Task 3: Move the base URL and guard it

**Files:**
- Modify: `src/seo/site.ts`, `README.md`, `AGENTS.md`
- Test: `e2e/seo.spec.ts`

**Interfaces:**
- Consumes: `SITE_URL_FALLBACK` and `resolveSiteUrl()` from `src/seo/site.ts`; `usePageSeo()`,
  `scripts/gen-sitemap.ts` read through them.
- Produces: a build whose every absolute URL is on `https://dreamystudio.vercel.app`, whether
  `VITE_SITE_URL` is set or not.

- [ ] **Step 1: Write the failing guards in `e2e/seo.spec.ts`**

Append:
```ts
test('no served page still points at the retired host', async ({ page }) => {
  for (const path of ['/', '/es', '/projects', '/es/projects', '/projects/dark-forest']) {
    const html = await (await page.request.get(path)).text()
    expect(html, path).not.toContain('ddreamm7')
  }
})

test('canonical host matches the sitemap host', async ({ page }) => {
  const xml = await (await page.request.get('/sitemap.xml')).text()
  const host = xml.match(/<loc>(https?:\/\/[^/<]+)/)?.[1]
  expect(host).toBe('https://dreamystudio.vercel.app')
  const html = await (await page.request.get('/projects')).text()
  const canonical = html.match(/<link[^>]+rel="canonical"[^>]*>/)?.[0] ?? ''
  expect(canonical).toContain(`${host}/projects`)
})
```

- [ ] **Step 2: Run the gate and confirm both fail**

`pnpm lint:check && pnpm build && pnpm test:e2e` → the first fails on every page (`ddreamm7` is still in
the canonical/OG/sitemap), the second fails because the host is `https://ddreamm7-portfolio.vercel.app`.

- [ ] **Step 3: Flip the fallback**

`src/seo/site.ts`:
```ts
export const SITE_URL_FALLBACK = 'https://dreamystudio.vercel.app'
```
Nothing else in `src/` changes: canonical, `hreflang`, `og:url`, cards and sitemap all derive from it.

- [ ] **Step 4: Update the written record**

- `README.md` line 1: `# dreamystudio-portfolio`.
- `AGENTS.md`, Metadata/SEO bullet: change the default to
  `https://dreamystudio.vercel.app`.
- `AGENTS.md`, new Analytics bullet (under Metadata/SEO or after Ambient motion):
  > **Analytics:** `src/App.vue` mounts `<Analytics />` and `<SpeedInsights />` from
  > `@vercel/analytics/vue` and `@vercel/speed-insights/vue`. Never use `inject()` /
  > `injectSpeedInsights()` — the plain inject functions have no route support, so client-side
  > navigations would not register as routes. Pageviews are verified with
  > `vercel api "/v1/query/web-analytics/visits/aggregate?projectId=prj_i1CmguEh8FqroHWcjOb1CTiUAk2l&by=route&since=<date>"`;
  > Speed Insights data is dashboard-only on Hobby (its API needs the paid Plus add-on).
- `AGENTS.md`, note that preview deploys already work via the Vercel Git integration (branch aliases
  `dreamystudio-git-<branch>-dreamy-studio.vercel.app`, SSO-protected, `vercel ls` / `vercel inspect`
  / `vercel curl`).

- [ ] **Step 5: Run the gate**

`pnpm lint:check && pnpm build && pnpm test:e2e` → green; `grep -r ddreamm7 dist | head` prints nothing
(only `docs/` history and the archived plans may still mention it).

- [ ] **Step 6: Commit**

```bash
git add src/seo/site.ts e2e/seo.spec.ts README.md AGENTS.md
git commit -m "chore(seo): move the base url to dreamystudio.vercel.app"
```

---

### Task 4: Route-aware pageviews and per-route Speed Insights

**Files:**
- Modify: `src/App.vue`
- Test: `e2e/analytics.spec.ts` (create)

**Interfaces:**
- Consumes: `@vercel/analytics/vue` (`Analytics`) and `@vercel/speed-insights/vue` (`SpeedInsights`),
  both installed; `useRoute()` comes from vue-router inside the components.
- Produces: a queue entry `['pageview', { route, path }]` on every mount and navigation, and a
  `data-route` attribute on the Speed Insights script that follows the same route string. Detail pages
  collapse to `/projects/[slug]`.

- [ ] **Step 1: Write the failing spec**

`e2e/analytics.spec.ts`:
```ts
import { test, expect, type Page } from './fixtures'

type Queued = [string, { route?: string; path?: string }]

const queuedPageviews = (page: Page) =>
  page.evaluate(() =>
    (((window as unknown as { vaq?: Queued[] }).vaq ?? []) as Queued[])
      .filter(([kind]) => kind === 'pageview')
      .map(([, data]) => data),
  )

const speedRoute = (page: Page) =>
  page.evaluate(() =>
    document
      .querySelector('script[src*="speed-insights"]')
      ?.getAttribute('data-route') ?? null,
  )

test('initial load queues a pageview for the current route', async ({ page }) => {
  await page.goto('/projects')
  await expect.poll(() => queuedPageviews(page)).toContainEqual({
    route: '/projects',
    path: '/projects',
  })
  await expect.poll(() => speedRoute(page)).toBe('/projects')
})

test('client-side navigation records the new route, not the first one', async ({ page }) => {
  await page.goto('/projects')
  await expect.poll(() => queuedPageviews(page)).not.toHaveLength(0)

  await page.locator('[data-testid="project-card"] h3 a').first().click()
  await expect(page).toHaveURL(/\/projects\/[^/]+$/)

  await expect.poll(() => queuedPageviews(page)).toContainEqual({
    route: '/projects/[slug]',
    path: expect.stringMatching(/^\/projects\/[^/]+$/),
  })
  await expect.poll(() => speedRoute(page)).toBe('/projects/[slug]')
})
```

- [ ] **Step 2: Run the gate and confirm both specs fail**

`pnpm lint:check && pnpm build && pnpm test:e2e` → `queuedPageviews` is `[]` (the `inject()` path never
calls `pageview()`) and `speedRoute` is `null` (the `injectSpeedInsights()` path never sets
`data-route`). The `script[src*="speed-insights"]` 404 under `pnpm preview` is expected and harmless.

- [ ] **Step 3: Swap the mounts**

`src/App.vue` becomes:
```vue
<script setup lang="ts">
import { Analytics } from '@vercel/analytics/vue'
import { SpeedInsights } from '@vercel/speed-insights/vue'
import AppLayout from '@/components/layout/AppLayout.vue'
import CustomCursor from '@/components/ui/CustomCursor.vue'
</script>

<template>
  <AppLayout />
  <CustomCursor />
  <Analytics />
  <SpeedInsights />
</template>
```
No props: `mode` defaults to auto, and the components detect vue-router and disable the vendor's own
auto-track. Keep both inside the app root so `useRoute()` resolves.

- [ ] **Step 4: Run the gate**

`pnpm lint:check && pnpm build && pnpm test:e2e` → green, including `e2e/hydration.spec.ts` (the
components render `null`, so prerendered and hydrated bodies still match). If `pnpm build` fails in the
vite-ssg prerender pass, check that both package versions still guard `window` in `inject()` /
`injectSpeedInsights()` before improvising a `ClientOnly` wrapper.

- [ ] **Step 5: Commit**

```bash
git add src/App.vue e2e/analytics.spec.ts
git commit -m "feat(analytics): track pageviews and vitals by route"
```

---

### Task 5: Verify the preview, merge, verify production analytics, archive

**Files:**
- Modify: `docs/superpowers/README.md` (status board)
- Move: `docs/superpowers/plans/07-ops.md` → `archive/plans/`, `docs/superpowers/specs/ops.md` →
  `archive/specs/`

- [ ] **Step 1: Push the branch and wait for the preview deployment**

```bash
git push -u origin feat/ops
vercel ls dreamystudio | head -8
```
Expected: a Preview deployment for `feat/ops`, alias
`dreamystudio-git-feat-ops-dreamy-studio.vercel.app` (name follows the renamed project; if it does not,
the git link broke in Task 1 — see Task 1 Step 4).

- [ ] **Step 2: Check the preview's build output on the new host**

```bash
vercel curl https://dreamystudio-git-feat-ops-dreamy-studio.vercel.app/sitemap.xml | grep -o 'https://[^/<]*' | sort -u
vercel curl https://dreamystudio-git-feat-ops-dreamy-studio.vercel.app/projects | grep -o 'rel="canonical" href="[^"]*"'
```
Expected: one host, `https://dreamystudio.vercel.app`, and the canonical is
`https://dreamystudio.vercel.app/projects`. `vercel curl` handles the preview's SSO protection.

- [ ] **Step 3: Ask for approval, merge ff-only, confirm the production deploy**

```bash
git switch main && git merge --ff-only feat/ops && git push
vercel ls dreamystudio | head -5
```
Expected: a Production deployment for the merge commit. Confirm
`https://dreamystudio.vercel.app` serves it (HTML title/canonical on the new host).

- [ ] **Step 4: Drive a real navigation, then read the numbers back**

Open `https://dreamystudio.vercel.app/` in a real browser (the owner's browser, or the browser tool),
click **Projects**, then open a project card, then wait ~10 minutes. Then query the API:
```bash
TODAY=$(date -u +%F); FROM=$(date -u -d '30 days ago' +%F); P=prj_i1CmguEh8FqroHWcjOb1CTiUAk2l
vercel api "/v1/query/web-analytics/visits/aggregate?projectId=$P&by=route&since=$FROM&until=$TODAY"
vercel api "/v1/query/web-analytics/visits/aggregate?projectId=$P&by=route&environment=production&since=$FROM&until=$TODAY"
```
Expected: rows with non-empty `route` values — `/`, `/projects`, `/projects/[slug]` — where before this
plan the entire 31-day window returned one row with `route: ""` (baseline: 31 pageviews, 2026-11-20 →
2026-12-19). If the fresh sample has not appeared yet, retry after 15 minutes before calling it a
failure; the queue test in Task 4 is the code-level proof.

Ask the owner to open the project's **Speed Insights** dashboard (Hobby keeps 7 days) and confirm a
route breakdown appears — the API cannot be queried on this plan (`payment_required`: Speed Insights
Plus). Record their confirmation; do not claim the dashboard shows something nobody looked at.

- [ ] **Step 5: Decommission the old host in Search Console**

If the old host still answers, check whether Vercel's rename kept it aliased to production; if it answers
`DEPLOYMENT_NOT_FOUND`, note that nothing can be redirected (the hostname was released). Submit
`https://dreamystudio.vercel.app/sitemap.xml` in Search Console and request removal of the old host's
prefix if it was ever indexed. This is an owner action in the Search Console UI; record the date beside
the plan's result.

- [ ] **Step 6: Archive the plan and flip the status board**

```bash
git mv docs/superpowers/plans/07-ops.md docs/superpowers/archive/plans/07-ops.md
git mv docs/superpowers/specs/ops.md docs/superpowers/archive/specs/ops.md
```
In `docs/superpowers/README.md`:
- update the "Where things live" intro and the "Known gaps"/"Not done" lines that mention plan 07 and
  the non-route-aware analytics;
- add a Landed row `07 | [Ops](archive/plans/07-ops.md) · [spec](archive/specs/ops.md) | …` with the
  new names, the host, the route-aware analytics result and the verification numbers you actually saw;
- leave "In flight" and "Next — not yet written" empty (nothing is queued after 07).

- [ ] **Step 7: Commit, open/merge as approved, final gate**

```bash
git add -A docs/superpowers
git commit -m "docs(plans): archive plan 07 — rename, route-aware analytics and previews"
```
Run `pnpm lint:check && pnpm build && pnpm test:e2e` on the final tree; on `main` after the merge,
confirm CI is green.

---

## Verification table

| Claim | Command / evidence | Pass condition |
|---|---|---|
| Repo renamed | `gh repo view dreamy-studio/dreamystudio-portfolio` | succeeds; old path 301s |
| Project renamed, host moved | `vercel project ls`; `curl -sI https://dreamystudio.vercel.app` | name `dreamystudio`; host 200 |
| Base URL is the new host | `pnpm build`; `grep -r ddreamm7 dist` | no matches |
| Stale host guard | `e2e/seo.spec.ts` | both new tests pass |
| Canonical = sitemap host | `e2e/seo.spec.ts` | hosts equal, `https://dreamystudio.vercel.app` |
| Route-aware pageviews (local) | `e2e/analytics.spec.ts` | queue contains `/projects` then `/projects/[slug]` |
| Per-route vitals tagging (local) | `e2e/analytics.spec.ts` | `data-route` equals the same routes |
| Prerender/hydration intact | `pnpm build`; `e2e/hydration.spec.ts` | build succeeds; all three routes match |
| Preview deploy follows the rename | `vercel ls dreamystudio`; `vercel curl …/sitemap.xml` | preview alias exists, sitemap host is the new host |
| Real pageviews by route | Web Analytics API `by=route` | non-empty routes after a real navigation |
| Real per-route CWV | Speed Insights dashboard | owner confirms route breakdown (API needs Plus) |

## Done when

- `pnpm lint:check && pnpm build && pnpm test:e2e` is green on `main`, CI green.
- `https://dreamystudio.vercel.app` serves canonicals, OG URLs, hreflang and sitemap all on the new
  host; no served page mentions `ddreamm7`.
- Web Analytics returns non-empty `route` values for fresh pageviews; Speed Insights dashboard shows a
  per-route breakdown.
- The old host's behaviour after the rename is recorded (redirect, 200, or released), and the new
  sitemap is submitted.
- Plan 07 and its spec are archived and the status board lists 07 landed.

## Risks worth naming

1. **`dreamystudio` may be taken.** The target host returned `DEPLOYMENT_NOT_FOUND`, which means unclaimed
   *or* reserved-but-empty. If the rename is rejected, stop and report — do not pick a variant without
   the owner.
2. **The old host is probably gone.** Renaming releases `ddreamm7-portfolio.vercel.app`; if any external
   link (resume, GitHub profile) already points at it, it breaks. Pre-launch traffic is tiny (58
   visitors lifetime), which is why the owner accepted this.
3. **Analytics lag.** Vercel Web Analytics can take minutes to aggregate; the plan's Step 4 allows a
   retry before calling the route dimension a failure.
4. **Preview SSO.** `ssoProtection` covers preview URLs, so a plain `curl` gets a login page; use
   `vercel curl` or the browser with the owner's session.
5. **The renamed project's git link.** GitHub redirects the renamed repo, but if the next push does
   not trigger a deployment, run `vercel git connect` on the new repo path.
