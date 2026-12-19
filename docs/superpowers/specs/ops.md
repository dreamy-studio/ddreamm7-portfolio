# Ops — rename, route-aware analytics and per-route vitals

The site is live at `ddreamm7-portfolio.vercel.app`, built by Vercel from
`github.com/dreamy-studio/ddreamm7-portfolio`, with Web Analytics and Speed Insights already enabled.
Four roadmap items remain: **the rename**, **route-aware pageviews**, **per-route Core Web Vitals** and
**preview deploys**. This spec records what each one actually requires today, then decides the order.

Recon run on 2026-12-19 (`vercel api`, `vercel project inspect`, `vercel ls`, `curl`):

| Question | Answer |
|---|---|
| Web Analytics | enabled (`hasData: true`); Hobby plan keeps **31 days** of data; lifetime 58 visitors / 175 pageviews |
| Speed Insights | enabled (`hasData: true`, last payload 2026-11-15); Hobby plan keeps **7 days**; the **API requires the paid Speed Insights Plus add-on** |
| Pageviews by `requestPath` (last 31 days) | `/` 14, `/es` 4, `/projects` 3, `/es/projects` 3, `/skills` 3, `/contact` 2, `/experience` 2 |
| Pageviews by `route` (same window) | **`""` — 31 pageviews, one empty route.** Client-side navigations are not recorded as routes |
| Git integration | connected, production branch `main`, owner `dreamy-studio` |
| Preview deploys | already working: `ddreamm7-portfolio-git-feat-content-and-assets-dreamy-studio.vercel.app`, target `preview`, status Ready |
| Preview access | `ssoProtection.deploymentType = all_except_custom_domains` — preview URLs need a Vercel login |
| Project env vars | **none** — `VITE_SITE_URL` is unset, so the fallback in `src/seo/site.ts` is what ships |
| `dreamystudio.vercel.app` (target) | `404 DEPLOYMENT_NOT_FOUND` — not serving anything, so it is either free or reserved |

**Approach (agreed with the owner):** rename first, analytics second, one plan. The rename is a
GitHub rename, a Vercel project rename and one base-URL change; analytics is a swap of two imports. The
owner chose `.vercel.app` only for now, and the agent verifies analytics through the Vercel CLI rather
than asking for a screenshot.

## Decisions

### D1. Rename first, then analytics

The owner's order. It is also the cheaper order: analytics pageview history is stored per project, not
per host, so nothing is lost either way — but the canonical, `hreflang`, `og:url`, sharing cards and the
sitemap must point at the host that will actually be verified, or the first numbers you look at describe
a URL the site no longer owns.

### D2. Names

| Thing | Now | Target |
|---|---|---|
| GitHub repo | `dreamy-studio/ddreamm7-portfolio` | `dreamy-studio/dreamystudio-portfolio` |
| Vercel project | `ddreamm7-portfolio` | `dreamystudio` |
| Production host | `https://ddreamm7-portfolio.vercel.app` | `https://dreamystudio.vercel.app` |

Names are the ones decided in plan 03's appendix. **No custom domain in this plan** (owner's call): the
site is pre-launch, so the `.vercel.app` host can stay an implementation detail until a domain exists.
If a domain is ever added, it becomes the canonical and this plan's base URL changes once more, in one
place (`src/seo/site.ts`).

### D3. The old host will probably die, and that is accepted

Renaming a Vercel project releases the old `*.vercel.app` subdomain, and a hostname you no longer control
cannot be 301'd. The plan therefore:

- records whether the old host still resolves **immediately after** the rename, and if it does, keeps it
  alive as a project domain pointing at production;
- accepts the break if Vercel refuses (the likely outcome), and compensates: nothing is indexed under
  the old host yet beyond the sitemap, the site has no inbound links yet, and the sitemap is resubmitted
  under the new host;
- does **not** build a redirect layer for a host we may not own. A `vercel.json` redirect keyed on
  `host` only works while the old host still points at this project.

### D4. Analytics through the framework components, not `inject()`

`@vercel/analytics`'s `inject()` has **no route support** — that is the whole reason the `route`
dimension is a single empty string. Both packages ship Vue components that take the route from
`useRoute()`, disable the vendor's own auto-track, and re-emit on every navigation:

- `@vercel/analytics/vue` → `<Analytics />`, calls `pageview({ route, path })` in `setup()` and on
  `watch(route, …)`.
- `@vercel/speed-insights/vue` → `<SpeedInsights />`, calls `configure.setRoute(route)` on mount and on
  navigation, which writes `data-route` on the injected `<script>`.

Both `render()` `null` and both guard `window`, so the vite-ssg prerender pass is unaffected (verified in
the installed 2.0.1 / 2.1.1 sources). `computeRoute(path, params)` collapses parameterised URLs, so the
five project detail pages group as `/projects/[slug]` instead of five near-identical routes.

`src/App.vue` loses both `inject()` calls and the `onMounted` hook; `<Analytics />` and
`<SpeedInsights />` sit beside `<AppLayout />` and `<CustomCursor />`.

### D5. What the suite can prove locally

The vendor scripts are served by Vercel (`/_vercel/insights/script.js`,
`/_vercel/speed-insights/script.js`) and 404 under `pnpm preview`. Route-awareness is still observable,
because both packages queue before the script exists:

- `window.vaq` receives `['pageview', { route, path }]` on mount and on every navigation.
- the Speed Insights `<script>` carries `data-route`, updated per navigation.

So `e2e/analytics.spec.ts` asserts the queue entry and the `data-route` attribute after a real
client-side navigation (`/projects` → `/projects/dark-forest`), and both assertions fail if anyone
reverts to `inject()`/`injectSpeedInsights()`. That is the guard; real numbers are D7.

### D6. Preview deploys are verification and documentation, not work

The Git integration is already connected and created a Ready preview for the last branch. Nothing needs
building. The plan:

- keeps production deploys on `main` pushes and previews on every other branch (today's behaviour);
- verifies one preview end-to-end **after** the rename, so the preview aliases provably follow the new
  project name;
- leaves SSO protection on (`all_except_custom_domains`) and records it, because preview URLs contain
  unreleased content and the site is not something to publish by accident;
- records the CLI recipes (`vercel ls`, `vercel inspect`, `vercel curl`) in `AGENTS.md` so the next
  session does not rediscover them.

### D7. Who verifies what

| Signal | How | Window |
|---|---|---|
| Route-aware pageviews | agent: `vercel api "/v1/query/web-analytics/visits/aggregate?projectId=…&by=route&since=…"` must return non-empty `route` values after a real navigation | 31 days (Hobby) |
| Per-route Core Web Vitals | local `data-route` guard (D5) + one owner confirmation in the Speed Insights dashboard — the API is gated behind the paid Speed Insights Plus add-on | 7 days (Hobby) |
| Preview deploys | agent: `vercel ls`, `vercel inspect`, `vercel curl` against the branch alias | — |
| Base URL everywhere | local `pnpm build` + `e2e/seo.spec.ts` guard: no `ddreamm7` in `dist`, canonical host equals sitemap host | build time |

Buying Speed Insights Plus is explicitly not in scope: it changes billing, and the dashboard already
shows the per-route breakdown on Hobby. The plan states the limitation instead of quietly pretending the
CLI can read it.

### D8. `VITE_SITE_URL` stops being implicit

The project has no environment variables at all today, so the fallback in `src/seo/site.ts` is what
ships — a rename that only edits the fallback would leave the deployed base URL dependent on a file, and
a rename that only sets the env var would leave local builds pointing at a dead host. The plan does both,
and `e2e/seo.spec.ts` gains a guard so neither can silently drift:

- no page's canonical, `og:url` or `hreflang` contains `ddreamm7`;
- the host in `sitemap.xml` equals the host in each page's canonical.

### D9. The old name is not to reappear

`README.md`'s title and `AGENTS.md`'s site-URL sentence both name the old host. Both are written record,
not code, so both are updated in this plan; the archived plans keep their historical names on purpose.

## Out of scope

- Custom domain, DNS, Search Console verification of a new property (the sitemap resubmit is the only
  Search Console action).
- Buying Speed Insights Plus or any other add-on.
- Changing hosting, CI or the build pipeline.
- Filtering the 404 page out of analytics, or any custom `track()` events: pageviews by route are the
  whole ask.
