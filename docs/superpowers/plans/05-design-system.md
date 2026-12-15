# Design System & Material 3 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or
> superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Replace the ad-hoc per-component styling with one Material 3 layer expressed in Catppuccin:
tokens, type scale, shape, elevation, state, a six-component kit, and a written guide that later work
follows — without changing routes, content or URLs.

**Architecture:** `src/styles/tokens.css` owns every raw value as `--md-sys-*`; `src/style.css` exposes
those to Tailwind v4 through `@theme`/`@theme inline`; `src/components/ui/` becomes the component kit and
every existing component is migrated onto it in place. No new runtime dependency, no web components, no
client-only rendering — the tokens resolve from CSS before any JS, which keeps `vite-ssg` prerendering
and hydration intact.

**Tech Stack:** Vue 3 `<script setup>`, Tailwind CSS v4 (`@theme`), `@catppuccin/tailwindcss`, TypeScript
strict, `vite-ssg`, Playwright, ESLint 10.

**Spec:** `docs/superpowers/specs/design-system.md` — read it first. The D2 color table, D3 type table and
D10 component contracts are normative; this plan does not repeat their values.

## Global Constraints

- Every value comes from a token. No hex/`rgb`/`hsl`/`oklch` outside `src/styles/tokens.css` (the
  `index.html` theme-color metas are the one exception and are not under `src/`).
- Components use role utilities only. `ctp-*` utilities are legal only in `src/style.css`.
- The accent is decoration: no `text-primary`/`text-accent`, no accent icons, no solid accent behind
  text, no accent-only focus/selection. Filled CTAs are neutral; tonal buttons carry the accent.
- Every migrated surface must be checked in **both** Mocha and Latte, in both languages.
- No route, URL, sitemap, navigation or locale-copy changes in this plan; those are plan 06.
- SSR safety: tokens are CSS only; no `window`/`document` at module scope, no client-only components.
- Gate for every task: `pnpm lint:check && pnpm build && pnpm test:e2e` (this builds before testing —
  never run bare `playwright test`). Docs-only tasks run `pnpm lint:check` only.
- One commit per task, message from the task block. Do not push, open a PR or merge without approval.
- Starts from `main` **after plan 04 merges**; `ProjectsSection`, `ProjectCard` and `ProjectArt` exist
  there. Baseline: 113 passed / 7 skipped.

## Review Focus

These are the failure modes the spec implies but no single task's tests fully cover. Each has a check
below; run them even when the gate is green.

1. **Latte rendering.** A role tuned for Mocha can leave a card invisible or text unreadable in Latte.
   Token task adds a browser-side contrast matrix test for all 14 accents × 2 flavors.
2. **Tonal-container contrast.** `on-surface` on `primary-container` must stay ≥ 4.5:1 for every accent,
   because the mix is runtime. The same matrix test asserts it.
3. **Focus and keyboard after the dialog migration.** State layers must not eat the focus ring, and the
   mobile panel must trap/restore focus. Task 7 extends the design spec with Escape + focus return.
4. **Mobile overflow from the new type scale.** Display/headline roles get large at narrow widths.
   Task 8 adds a 320 px no-horizontal-scroll test.
5. **Hydration.** Tokens are static CSS; no component may branch on the browser during render. The
   existing `e2e/hydration.spec.ts` must stay green after every task.

---

### Task 1: Token layer

**Files:**
- Create: `src/styles/tokens.css`
- Modify: `src/style.css`, `src/data/accents.ts`, `src/components/ui/AccentPicker.vue`
- Test: `e2e/tokens.spec.ts` (create)

**Interfaces:**
- Produces: CSS custom properties `--md-sys-color-*` (roles exactly as spec D2),
  `--md-sys-shape-*`, `--md-sys-elevation-*`, `--md-sys-state-*`, `--md-sys-motion-*`.
- Produces: `AccentMeta { id: AccentId; color: string }` (was `mochaHex`/`latteHex`) and
  `accents[].color` holding a `var(--catppuccin-color-<id>)` string.
- Produces: `.state-layer` utility in `src/style.css`.

- [ ] **Step 1: Write `src/styles/tokens.css`**

Mocha defaults in `:root`, Latte overrides in `.latte`, using the D2 table verbatim (`primary` =
`var(--accent)`; containers via `color-mix`; the surface ramp direction per flavor). Shape tokens:
`none 0`, `xs 4px`, `sm 8px`, `md 12px`, `lg 16px`, `xl 28px`, `full 9999px`. Elevation 0–5 as
multi-layer shadows from `crust` with an `on-surface` tint at 3–6 % (level 0 = `none`). State opacities
`.08/.10/.10/.16`. Motion durations `100/200/300/500ms` and easings from spec D7.

- [ ] **Step 2: Expose tokens to Tailwind in `src/style.css`**

Import `./styles/tokens.css` after the Catppuccin import. Add `@theme inline` entries for all D2 roles
(`--color-primary`, `--color-on-primary`, … `--color-scrim`) so components write `bg-surface-container`,
`text-on-surface-variant`. Add `@theme` entries for radius (`--radius-xs`…`--radius-2xl` from the shape
tokens) and shadows (`--shadow-elevation-1..3`). Leave `--accent`, `--accent-soft`, `--accent-strong` in
place for decoration; delete `--color-accent-on` if nothing uses it after Task 3.

- [ ] **Step 3: Add the state layer and base interaction rules**

`.state-layer` (`position: relative; isolation: isolate`) with an `::after` overlay in `currentColor`,
`border-radius: inherit`, transitions on opacity, driven by `:hover`, `:focus-visible`, `:active` and the
state tokens. Change `::selection` to `primary-container` on `on-surface`. Replace the global
`:focus-visible` rule with `2px solid var(--md-sys-color-on-surface)`, offset 2 px, radius 2 px.

- [ ] **Step 4: Drop the per-flavor hex from `src/data/accents.ts`**

Replace `mochaHex`/`latteHex` with `color: 'var(--catppuccin-color-<id>)'` for all 14 entries. Update
`AccentPicker.vue` to read `a.color` (one value, no `flavor` branch) for both the swatches and
`currentSwatch`; remove the now-unused `useTheme` import. Keep `DEFAULT_ACCENT` and `isAccentId`.

- [ ] **Step 5: Write the contrast matrix test**

`e2e/tokens.spec.ts`: for each of the 14 accent ids × `['mocha','latte']`, set `document.documentElement`
class and `--accent` to `var(--catppuccin-color-<id>)` inside `page.evaluate`, append a probe div styled
`background: var(--md-sys-color-primary-container); color: var(--md-sys-color-on-primary-container)`,
read both computed colors, and assert contrast ≥ 4.5. Repeat with
`background: var(--md-sys-color-surface); color: var(--md-sys-color-on-surface)`. Include a WCAG
relative-luminance helper in the spec file.

- [ ] **Step 6: Run the test and the gate**

Run: `pnpm lint:check && pnpm build && pnpm test:e2e`.
Expected: gate green, 28 combinations ≥ 4.5:1. Teeth-check: temporarily set Mocha
`on-primary-container` to `--catppuccin-color-surface0` and confirm the spec fails for the light-text
accents; revert.

- [ ] **Step 7: Manual check**

`pnpm dev`: toggle Mocha/Latte and three accents (mauve, yellow, rosewater). Confirm cards, borders and
chips remain visible in both flavors.

- [ ] **Step 8: Commit**

```bash
git add src/styles/tokens.css src/style.css src/data/accents.ts src/components/ui/AccentPicker.vue e2e/tokens.spec.ts
git commit -m "feat(design): add Material 3 token layer over Catppuccin"
```

---

### Task 2: Type scale and section headings

**Files:**
- Modify: `src/style.css`, `src/components/ui/SectionHeading.vue`,
  `src/components/sections/{About,Skills,Projects,Experience,Contact}Section.vue`

**Interfaces:**
- Consumes: tokens from Task 1.
- Produces: `SectionHeading` props `{ eyebrow?: string; level?: 1 | 2 | 3 }` — the `shimmer` prop is
  removed. `level` still chooses the tag only.

- [ ] **Step 1: Emit the 15 type roles**

In `src/style.css` add one `--text-<role>` entry per row of spec D3 with `--text-<role>--line-height`
and `--text-<role>--letter-spacing` (px converted to rem). Do **not** emit `--font-weight`.

- [ ] **Step 2: Rewrite `SectionHeading.vue`**

Eyebrow: `label-large` uppercase, `text-on-surface-variant`, with a 2 px `bg-primary` rule (decoration).
Heading: `text-headline-medium sm:text-headline-large`, `text-on-surface`, `font-bold`. Delete the scoped
shimmer styles and the `shimmer` prop.

- [ ] **Step 3: Update call sites**

Remove `shimmer` from every `<SectionHeading>` usage. Keep each section's existing `:level` (plan 06
changes those to `level="2"` on home).

- [ ] **Step 4: Gate and commit**

Run: `pnpm lint:check && pnpm build && pnpm test:e2e`.
Expected: green. The hydration spec proves the heading text still matches prerender.

```bash
git add src/style.css src/components/ui/SectionHeading.vue src/components/sections
git commit -m "feat(design): apply the material type scale to section headings"
```

---

### Task 3: Buttons

**Files:**
- Create: `src/components/ui/AppButton.vue`
- Modify: `src/components/sections/HeroSection.vue`, `src/components/sections/AboutSection.vue`,
  `src/views/NotFoundView.vue`
- Delete: `src/components/ui/GradientButton.vue`
- Test: `e2e/design.spec.ts` (create)

**Interfaces:**
- Produces:
  `AppButton` props `{ variant?: 'filled' | 'tonal' | 'outlined' | 'text'; size?: 'sm' | 'md' | 'lg'; to?: RouteLocationRaw; href?: string; type?: 'button' | 'submit' | 'reset'; disabled?: boolean; block?: boolean; ariaLabel?: string }`, default slot.
- Produces: `design.spec.ts`, extended by Tasks 4, 5, 7, 8, 10.

- [ ] **Step 1: Write `AppButton.vue`**

Render `RouterLink` when `to`, `a` when `href`, otherwise `button` with `type`. Classes: shape `full`,
`label-large`, heights 32/40/48 with 12/16/24 px horizontal padding, `.state-layer`, focus ring from the
global rule, `disabled`/`aria-disabled` at 38 % with no state layer. Variant mapping per spec D10:
filled `bg-on-surface text-surface`, tonal `bg-primary-container text-on-surface`, outlined
`bg-surface text-on-surface border border-outline`, text `text-on-surface bg-transparent`. Never a solid
accent behind text.

- [ ] **Step 2: Migrate call sites and delete `GradientButton`**

Mapping: `variant="primary"` → `variant="filled"`; `variant="outline"` → `variant="outlined"`;
`variant="ghost"` → `variant="text"`. In `NotFoundView`, replace the `<RouterLink><GradientButton>` wrapper
with `<AppButton :to="{ name: 'home' }">`. Delete the old file.

- [ ] **Step 3: Start `e2e/design.spec.ts`**

Assertions: a filled button's computed `background-color` equals the body's computed `color`
(`on-surface`) and its text color equals the page `surface`; a tonal button's background equals
`--md-sys-color-primary-container`; every button is reachable with `Tab` and shows a non-`none`
`outline-style` with ≥ 2 px width when focused by keyboard.

- [ ] **Step 4: Gate and commit**

Run: `pnpm lint:check && pnpm build && pnpm test:e2e`.
Expected: green, including `e2e/design.spec.ts`.

```bash
git add src/components/ui src/components/sections src/views e2e/design.spec.ts
git commit -m "feat(design): replace gradient buttons with the material button"
```

---

### Task 4: Icon buttons, top app bar and header controls

**Files:**
- Create: `src/components/ui/AppIconButton.vue`, `src/components/layout/AppTopBar.vue`
- Modify: `src/components/layout/AppHeader.vue`, `src/components/ui/ThemeToggle.vue`,
  `src/components/ui/LocaleSwitcher.vue`, `src/components/ui/AccentPicker.vue`,
  `src/components/ui/SocialIconLink.vue`
- Test: `e2e/design.spec.ts`

**Interfaces:**
- Produces: `AppIconButton` props `{ label: string; to?: RouteLocationRaw; href?: string; type?: 'button' | 'submit' | 'reset'; selected?: boolean; variant?: 'standard' | 'filled' | 'tonal' }`, default slot (the icon), 44×44 minimum, shape `full`.
- Produces: `AppTopBar` with a default slot, rendering the sticky `<header>` shell.

- [ ] **Step 1: Write `AppIconButton.vue`**

`label` is required and becomes `aria-label` + `title`; `selected` becomes `aria-pressed` for buttons.
Icon color `on-surface` or `on-surface-variant`; never accent. Same shell logic as `AppButton` (RouterLink
/ `a` / `button`).

- [ ] **Step 2: Write `AppTopBar.vue` and use it in `AppHeader.vue`**

Sticky, `bg-surface/85`, `backdrop-blur`, one `border-b border-outline-variant`, no elevation. Move the
existing `<header>` attributes into it; `AppHeader` keeps the logo, nav, controls and `MobileNav`.

- [ ] **Step 3: Migrate the controls**

Theme toggle, locale switch, accent trigger and social links render on `AppIconButton` (pass the existing
inline SVG as the slot; the locale switch keeps its `EN`/`ES` text). The accent trigger's swatch becomes
a `block size-5 rounded-full ring-2` span in the slot. The hamburger trigger also becomes an
`AppIconButton` with `aria-expanded`/`aria-controls` set through attrs.

- [ ] **Step 4: Extend `e2e/design.spec.ts`**

Add: every button in `header` and `#mobile-nav` has a bounding box ≥ 44×44; clicking the theme toggle adds
`latte` to `<html>` and changes the computed `--md-sys-color-surface` value (read before/after).

- [ ] **Step 5: Gate and commit**

Run: `pnpm lint:check && pnpm build && pnpm test:e2e`.
Expected: green (`navigation.spec.ts` still finds the accent button by name).

```bash
git add src/components/ui src/components/layout e2e/design.spec.ts
git commit -m "feat(design): migrate header controls to icon buttons and a top app bar"
```

---

### Task 5: Chips

**Files:**
- Create: `src/components/ui/AppChip.vue`
- Modify: `src/components/sections/SkillsSection.vue`, `src/views/ProjectDetailView.vue`
- Delete: `src/components/ui/TagChip.vue`

**Interfaces:**
- Produces: `AppChip` props `{ label: string; href?: string; selected?: boolean; variant?: 'assist' | 'filter' }`; renders `a[target=_blank][rel=noopener noreferrer]` when `href`, else `span`.

- [ ] **Step 1: Write `AppChip.vue`**

Height 32, shape `sm`, `label-large`, `.state-layer`. Rest: `border border-outline`,
`text-on-surface-variant`, transparent. Selected: `bg-primary-container`, `text-on-surface`, plus a
check icon when `selected` (never accent text alone).

- [ ] **Step 2: Migrate call sites and delete `TagChip`**

Skills chips keep `:url="item.url"` → `:href="item.url"`. Project stack chips become
`<AppChip :label="tech" />`. Delete the old file.

- [ ] **Step 3: Extend `e2e/design.spec.ts`**

Assert a skill chip's computed height is 32 px and its text color equals `--md-sys-color-on-surface-variant`;
assert the chip links still carry `target="_blank"` and `rel="noopener noreferrer"`.

- [ ] **Step 4: Gate and commit**

Run: `pnpm lint:check && pnpm build && pnpm test:e2e`.
Expected: green.

```bash
git add src/components/ui src/components/sections src/views e2e/design.spec.ts
git commit -m "feat(design): replace tag chips with material chips"
```

---

### Task 6: Cards

**Files:**
- Create: `src/components/ui/AppCard.vue`
- Modify: `src/components/projects/ProjectCard.vue`, `src/components/projects/ProjectGrid.vue`,
  `src/components/sections/SkillsSection.vue`, `src/components/sections/ExperienceSection.vue`,
  `src/components/sections/ContactSection.vue`

**Interfaces:**
- Produces: `AppCard` props `{ variant?: 'filled' | 'elevated' | 'outlined'; interactive?: boolean; as?: string }`, default slot, padding 16/24, shape `md`.
- Preserves: `data-testid="project-card"`, the `h3` heading and every status test id.

- [ ] **Step 1: Write `AppCard.vue`**

Variants: filled `bg-surface-container`, elevated `bg-surface-container-low shadow-elevation-1`,
outlined `bg-surface-container-lowest border border-outline-variant`. `interactive` adds `.state-layer`
and an `outline` border on hover (accent border only as extra decoration). Root element is `as`
(default `div`), so `ProjectCard` can keep `article`.

- [ ] **Step 2: Migrate the card call sites**

Project cards → `AppCard as="article" variant="elevated"` (featured keeps `sm:col-span-2`). Skill groups →
`filled`. Experience entries → `outlined` on each `<li>`, timeline rail `border-l-2 border-outline-variant`,
dot `bg-primary` with a `surface` ring. Contact block → `filled` container around the social links.

- [ ] **Step 3: Gate and commit**

Run: `pnpm lint:check && pnpm build && pnpm test:e2e`.
Expected: green, including every `projects.spec.ts` assertion.

```bash
git add src/components/ui src/components/projects src/components/sections
git commit -m "feat(design): give cards the material surface and elevation roles"
```

---

### Task 7: Dialog, mobile navigation and accent popover

**Files:**
- Create: `src/components/ui/AppDialog.vue`
- Modify: `src/components/layout/MobileNav.vue`, `src/components/ui/AccentPicker.vue`,
  `src/components/layout/AppHeader.vue`

**Interfaces:**
- Produces: `AppDialog` props `{ open: boolean; label: string }`, emits `close`; slots `default` and
  `actions`. Renders a fixed scrim + panel, `role="dialog" aria-modal="true" aria-label=label`.

- [ ] **Step 1: Write `AppDialog.vue`**

Scrim `bg-scrim`, panel `bg-surface-container-high shadow-elevation-3 rounded-xl` with max width 28 rem
and 16/24 padding. On open: lock `document.body` overflow, move focus to the first focusable element,
trap `Tab`/`Shift+Tab`, close on `Escape`, restore focus to the element that opened it. Do not render the
DOM at all when closed unless a transition is running.

- [ ] **Step 2: Move the mobile panel onto `AppDialog`**

`MobileNav` keeps the trigger and `#mobile-nav` on the dialog panel (tests locate it), passes
`t('nav.menu')` as the label, and closes on route change and on any link click. Settings controls stay
inside.

- [ ] **Step 3: Restyle the accent popover**

Keep `role="dialog"` and `aria-pressed` swatches; surface becomes `bg-surface-container-high`,
`rounded-md`, `shadow-elevation-2`, rows with `.state-layer` and `text-on-surface-variant` labels. The
trigger keeps `aria-expanded`/`aria-haspopup="dialog"`.

- [ ] **Step 4: Extend `e2e/design.spec.ts`**

On the mobile project: open the menu, assert `document.body.style.overflow === 'hidden'`, press `Escape`,
assert the dialog is hidden, body overflow is restored and `document.activeElement` is the trigger.

- [ ] **Step 5: Gate and commit**

Run: `pnpm lint:check && pnpm build && pnpm test:e2e`.
Expected: green (the existing navigation spec's Escape and settings assertions still pass).

```bash
git add src/components/ui src/components/layout e2e/design.spec.ts
git commit -m "feat(design): move the mobile panel and accent popover onto a material dialog"
```

---

### Task 8: Sections, pages and the personality layer

**Files:**
- Modify: `src/components/sections/HeroSection.vue`, `src/components/sections/AboutSection.vue`,
  `src/components/sections/ExperienceSection.vue`, `src/components/sections/ContactSection.vue`,
  `src/components/projects/ProjectArt.vue`, `src/views/ProjectDetailView.vue`,
  `src/views/NotFoundView.vue`, `src/components/layout/AppFooter.vue`,
  `src/components/layout/AppHeader.vue`, `src/components/layout/MobileNav.vue`, `src/style.css`
- Test: `e2e/design.spec.ts`

- [ ] **Step 1: Hero**

`h1` becomes `text-display-small sm:text-display-medium lg:text-display-large font-extrabold
text-on-surface`; delete the gradient `<span>`. Add an `aria-hidden` absolutely-positioned accent glow
(blur + `bg-accent` at low opacity) behind the text. The location badge becomes
`border-outline-variant bg-surface-container text-on-surface-variant`. The scroll cue becomes
`text-on-surface-variant` (the accent text rule). CTAs use `AppButton`.

- [ ] **Step 2: About**

Remove the scoped `#hex` gradients and shimmer keyframes; style `.bio-link-osu` and
`.bio-link-catppuccin` as `color: var(--md-sys-color-on-surface); text-decoration: underline;
text-decoration-color: var(--md-sys-color-primary); font-weight: 700`. Keep the class names and the locale
HTML untouched.

- [ ] **Step 3: Experience**

Period label `text-on-surface-variant` (accent text is banned), role `text-title-medium`, org
`text-on-surface-variant`, description `text-body-medium`. Rail and dot use the token roles from Task 6.

- [ ] **Step 4: Project art, project detail and 404**

`ProjectArt`: frame `bg-surface-container-low`, `border border-outline-variant`, `rounded-md`; placeholder
label `on-surface-variant`; replace the inline `style` background with a class in the component's scoped
CSS using tokens. Detail: role line `text-on-surface-variant`, meta labels `label-small`
`text-on-surface-variant`, section `h2` `text-title-large`, captions `label-small on-surface-variant`,
source/download links `AppButton variant="outlined"`. 404: tokens + `AppButton`.

- [ ] **Step 5: Navigation, footer and base CSS**

Header/footer/mobile nav links: `text-on-surface-variant`, current `text-on-surface` plus a 2 px
`bg-primary` underline or `aria-current` styling (never accent text); hover uses `.state-layer`. Footer
copyright `body-small`, progress track `bg-surface-container`, bar `bg-primary` (decoration). Remove any
remaining `ctp-*` utilities from `src/components` and `src/views`.

- [ ] **Step 6: Extend `e2e/design.spec.ts`**

Add: at a 320×640 viewport on `/`, `/projects` and `/projects/dark-forest`,
`document.documentElement.scrollWidth <= innerWidth + 1`; and the hero `h1` computed color equals
`--md-sys-color-on-surface` (no transparent gradient).

- [ ] **Step 7: Gate and commit**

Run: `pnpm lint:check && pnpm build && pnpm test:e2e`.
Expected: green.

```bash
git add src/components src/views src/style.css e2e/design.spec.ts
git commit -m "feat(design): finish the material pass over sections and pages"
```

---

### Task 9: The style guide

**Files:**
- Create: `docs/design/style-guide.md`
- Modify: `AGENTS.md`

**Interfaces:**
- Consumes: the final token names and component APIs from Tasks 1–8.
- Produces: the document later plans cite instead of rediscovering rules.

- [ ] **Step 1: Write the guide**

Six sections, as spec D13: principles; tokens (color role table with the Mocha/Latte values, type scale,
shape, elevation, state, motion); component catalogue with variants/sizes/states and the classes each
uses; patterns (section rhythm, card grids, navigation, dialogs); do/don't with short code snippets; and
the new-component checklist (token-only values, both flavors, keyboard, focus, reduced motion, SSR,
tests). State the accent rule and the "two text colors" rule as acceptance criteria.

- [ ] **Step 2: Point `AGENTS.md` at it**

Add one line under conventions: the guide lives at `docs/design/style-guide.md` and every new component
follows it; conflicts are resolved by changing the guide and the token together.

- [ ] **Step 3: Verify and commit**

Run: `pnpm lint:check`.
Expected: passes. Check every class named in the guide exists in the code (`grep` the class).

```bash
git add docs/design/style-guide.md AGENTS.md
git commit -m "docs(design): write the material style guide"
```

---

### Task 10: Token guard

**Files:**
- Create: `scripts/check-style-tokens.ts`
- Modify: `package.json`, `e2e/design.spec.ts`

- [ ] **Step 1: Write the script**

Scan `src/**/*.{vue,ts,css}` (skip `src/styles/tokens.css`). Fail with file:line and the offending match on:
hex colors (`#rgb`, `#rrggbb`, `#rrggbbaa`), `rgb(`/`hsl(`/`oklch(`/`lab(`; Tailwind arbitrary color
utilities (`(bg|text|border|ring|outline|fill|stroke|from|via|to|decoration|shadow)-[…]` containing a
color); `ctp-*` utilities in `src/components`, `src/views` and `src/App.vue`; and
`text-primary`/`text-accent`/`fill-primary`/`stroke-primary`/`fill-accent`/`stroke-accent` (with
`(?![\w-])` so `text-on-primary-container` passes). Then read `src/styles/tokens.css` and fail if any
required color role from spec D2 is missing.

- [ ] **Step 2: Wire it into the gate**

`package.json`: `"lint:check": "eslint . && node scripts/check-style-tokens.ts"` and
`"lint": "eslint . --fix && node scripts/check-style-tokens.ts"`.

- [ ] **Step 3: Teeth-check all three rules**

(a) add `class="text-[#ff0000]"` to a component → script fails, revert; (b) add `class="text-accent"`
→ fails, revert; (c) comment out `--md-sys-color-outline-variant` → fails, revert. Paste the real output
of each.

- [ ] **Step 4: Gate and commit**

Run: `pnpm lint:check && pnpm build && pnpm test:e2e`.
Expected: green, `e2e/tokens.spec.ts` and `e2e/design.spec.ts` included.

```bash
git add scripts/check-style-tokens.ts package.json
git commit -m "chore(design): guard the token layer against drift"
```

---

## Verification table

| Task | Proves |
|---|---|
| 1 | Tokens resolve in both flavors; 28 contrast pairs pass |
| 2 | Type scale applied; prerender and hydration unchanged |
| 3 | Buttons carry neutral fill + tonal accent; focus ring present |
| 4 | 44 px targets; theme toggle swaps tokens |
| 5 | Chips keep link semantics |
| 6 | Cards keep every project assertion |
| 7 | Dialog traps/restores focus; body scroll locked |
| 8 | Both languages, both flavors, 320 px, no accent text |
| 9 | Guide matches the code |
| 10 | Drift fails loudly |

Final run before hand-off: `pnpm lint:check && pnpm build && pnpm test:e2e`; report the real counts
(baseline 113 passed / 7 skipped).
