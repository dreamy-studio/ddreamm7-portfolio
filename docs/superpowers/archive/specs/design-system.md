# Design system & Material 3 — design

The site's only design rule today is the Catppuccin palette. Surfaces, radii, elevation, spacing, type,
states and component anatomy were each invented per file, so a chip, a card, a button and the header
solve the same problems differently. This design makes Material 3 the site's design language, expressed
entirely through Catppuccin and our own Vue + Tailwind components, and writes the guide that every later
component must follow.

**Approaches considered (agreed with the owner):**

- **A — adopt `@material/web`.** Rejected. The library is in maintenance mode pending new maintainers,
  its elements are Lit custom components that register at import time (so `vite-ssg` would prerender
  empty tags and the client would pop them in), and the site only has ~5 controls where the library
  could apply.
- **B — implement the design language ourselves (chosen).** Material 3 tokens, type scale, shape,
  elevation, state layers and component contracts, as CSS custom properties + Tailwind v4 utilities +
  Vue components. No new runtime dependency, fully prerender-safe, Catppuccin stays the source of truth.
- **C — add a token file only, leave the components.** Rejected: the incoherence is in the components,
  not in the missing variables.

## Goals

- One token layer, one component kit, one written guide. Every visible control maps to a documented
  component and every value comes from a token.
- Catppuccin Mocha/Latte remain the only palettes; the runtime accent picker keeps working.
- Preserve what makes the site itself: GSAP reveals, typewriter, custom cursor, hero gradient.
- No regression in accessibility, prerendering, SEO or the e2e suite.

## Non-goals

- No `@material/web`, no Lit, no web components, no Material icon font (inline SVG stays).
- No Material components nothing on the site needs: text fields, date pickers, FAB, snackbar,
  navigation rail, bottom app bar.
- No route or content changes in this plan; those belong to the home-composition plan.
- No screenshot-based visual regression suite.

## Anti-goals (what failure looks like)

- A page that reads as a generic Material demo instead of this Catppuccin portfolio.
- Two systems side by side (old gradient buttons on new cards).
- A guide that is theory while the code ignores it.
- Latte looking like a broken Mocha — every role must be tuned for both flavors.

## Constraints

- `vite-ssg` prerenders every route: no client-only rendering, no custom elements, no runtime
  CSS-in-JS. Tokens must resolve from CSS alone, before any JS runs.
- Tailwind v4 (`@theme`, `@theme inline`). `@catppuccin/tailwindcss` already defines
  `--catppuccin-color-*` under `.mocha` / `.latte` on `<html>`.
- The accent is a runtime inline `--accent` on `<html>` pointing at one of those variables.
- TypeScript strict with `verbatimModuleSyntax`; ESLint 10; the gate is
  `pnpm lint:check && pnpm build && pnpm test:e2e`.
- `docs/superpowers/` holds plans and specs only. The style guide is a living document, not a plan.

---

## The system

### D1. Token layer and file layout

- `src/styles/tokens.css` — the only place raw values live. Defines the Material 3 system roles as CSS
  custom properties: `--md-sys-color-*`, `--md-sys-shape-*`, `--md-sys-elevation-*`,
  `--md-sys-state-*`, `--md-sys-motion-*`. Defaults in `:root` are Mocha; `.latte` overrides the color
  roles. Imported by `src/style.css` directly after the Catppuccin import.
- `src/style.css` — keeps the base resets, exposes the tokens to Tailwind through `@theme` (colors,
  type scale, radius) so components write `bg-surface-container`, `text-title-medium`, `rounded-md`.
- `src/components/ui/` — the component kit. `docs/design/style-guide.md` — the written guide.
- Rule: a component never carries a raw color, radius, shadow or duration. If a value is missing, the
  token layer is wrong, not the component.

### D2. Color roles (Catppuccin → Material 3)

Only the roles the site actually uses are defined; unused Material roles are not invented.

| Material role | Mocha (`:root`) | Latte (`.latte`) |
|---|---|---|
| primary | `var(--accent)` | `var(--accent)` |
| on-primary | `--catppuccin-color-crust` | `--catppuccin-color-base` |
| primary-container | `color-mix(in oklab, var(--accent) 24%, var(--catppuccin-color-surface0))` | `color-mix(in oklab, var(--accent) 22%, var(--catppuccin-color-base))` |
| on-primary-container | `--catppuccin-color-text` | `--catppuccin-color-text` |
| secondary / on-secondary | `--catppuccin-color-blue` / crust\|base | same roles, Latte hexes |
| secondary-container | `color-mix(in oklab, blue 24%, surface0)` | `color-mix(in oklab, blue 22%, base)` |
| on-secondary-container | `--catppuccin-color-text` | `--catppuccin-color-text` |
| tertiary / on-tertiary | `--catppuccin-color-teal` / crust\|base | same roles |
| tertiary-container / on-tertiary-container | `color-mix(teal 24%, surface0)` / text | `color-mix(teal 22%, base)` / text |
| error / on-error | `--catppuccin-color-red` / crust\|base | same roles |
| error-container / on-error-container | `color-mix(red 24%, surface0)` / text | `color-mix(red 22%, base)` / text |
| surface | `base` | `base` |
| on-surface | `text` | `text` |
| surface-variant / on-surface-variant | `surface0` / `subtext1` | `surface0` / `subtext1` |
| surface-container-lowest | `crust` | `mantle` |
| surface-container-low | `mantle` | `crust` |
| surface-container | `surface0` | `surface0` |
| surface-container-high | `surface1` | `surface1` |
| surface-container-highest | `surface2` | `surface2` |
| outline / outline-variant | `surface2` / `surface1` | `surface2` / `surface1` |
| scrim | `color-mix(in oklab, crust 60%, transparent)` | `color-mix(in oklab, crust 32%, transparent)` |

The container ramp is monotonic **away from the page**, which is the opposite direction per flavor: in
Mocha a raised surface gets lighter (`base` → `surface0` → `surface1` → `surface2`), in Latte it gets
darker (`base` → `crust` → `surface0` → `surface1` → `surface2`). Catppuccin gives six steps, not ten,
so both flavors skip `base` inside the ramp; `lowest` is the recessed step, `container` the first
clearly raised one.

Surface ownership is fixed (a component does not pick its own):

| Surface | Role | Notes |
|---|---|---|
| Page background | `surface` | `base` in both flavors |
| Filled card / panel | `surface-container` | `surface0` in both, clearly raised |
| Elevated card | `surface-container-low` + elevation 1 | `mantle` (dark) / `crust` (light) |
| Recessed area (art frames) | `surface-container-low` + `outline-variant` | never `lowest` as a fill |
| Popover / menu | `surface-container-high` + elevation 2 | |
| Dialog | `surface-container-high` + elevation 3 | |
| Top app bar | `surface` at 85 % + blur | one hairline `outline-variant` |
| Borders / dividers | `outline-variant` | |

`--accent` is the runtime accent, so `primary` and every container that mixes it follow the accent picker
with no JS.

**Accent usage rule (chosen by the owner: one rule for both flavors).** The accent is a surface and
decoration color, never a text, icon or small-text-background color. The measured reason: in Mocha accent
text on `base` is 7.1–13.0:1 and accent fill with `crust` text is 8.1–14.8:1, but in Latte only mauve
(4.79:1) and red (4.80:1) clear 4.5:1 — the other eleven land at 2.31–3.48:1, below even the 3:1 non-text
floor. A per-flavor exception would be a second system, so:

- **Allowed:** `primary-container` tints (the mix stays close to the surface, so `on-surface` text keeps
  its contrast), decorative borders and underlines that are never the only state cue, the hero glow, the
  brand mark, illustrations and the custom cursor.
- **Forbidden:** `text-primary` / `text-accent`, accent-colored icons, a solid accent behind any text,
  and an accent-only focus ring, selection or current-item indicator.
- The main CTA is `on-surface` filled with `surface` text; the accent-carrying button is the **tonal**
  variant (`primary-container` + `on-surface`).
- Selection uses `primary-container` with `on-surface` text.
- `on-primary` stays defined for Material-role completeness but no component puts text on a solid accent,
  so it is documentary today.

Text remains `on-surface` or `on-surface-variant`; interactive icons use `on-surface`, and only
decorative SVG (the logo mark) may use the accent.

**Two text colors only.** Text is `on-surface` or `on-surface-variant`; hierarchy below that comes from
size and weight, never from a third, lower-contrast tint. Catppuccin's `subtext0`/`overlay0`/`overlay1`
are not used for text; the current 10–12 px captions that use `overlay1` move to `on-surface-variant`
(the style guide raises their size to label-small), which fixes contrast debt the site has today.

**Palette utilities are banned in components.** `bg-ctp-*`, `text-ctp-*` and friends are only legal in
`src/style.css` and `src/styles/tokens.css`. Components, views and sections use role utilities
(`bg-surface-container`, `text-on-surface-variant`). This is the rule that makes "one system" real.

`src/data/accents.ts` stops carrying `mochaHex`/`latteHex`: swatches reference
`var(--catppuccin-color-<id>)`, which is already flavor-aware. That removes the last hard-coded colors
from data. The two pre-JS `theme-color` metas in `index.html` stay — they paint browser chrome before any
JS runs, are language-independent, and are the one path the token check excludes.

### D3. Typography

- Family: Inter Variable for every role. JetBrains Mono only for code blocks and monospace numerals.
- 15 Material roles, expressed as Tailwind `--text-*` entries (size in rem, line-height, letter-spacing):

| Role | Size / line-height / tracking (px) | Weight |
|---|---|---|
| display-large | 57 / 64 / −0.25 | 700 |
| display-medium | 45 / 52 / 0 | 700 |
| display-small | 36 / 44 / 0 | 700 |
| headline-large | 32 / 40 / 0 | 700 |
| headline-medium | 28 / 36 / 0 | 700 |
| headline-small | 24 / 32 / 0 | 700 |
| title-large | 22 / 28 / 0 | 600 |
| title-medium | 16 / 24 / 0.15 | 600 |
| title-small | 14 / 20 / 0.1 | 600 |
| body-large | 16 / 24 / 0.5 | 400 |
| body-medium | 14 / 20 / 0.25 | 400 |
| body-small | 12 / 16 / 0.4 | 400 |
| label-large | 14 / 20 / 0.1 | 500 |
| label-medium | 12 / 16 / 0.5 | 500 |
| label-small | 11 / 16 / 0.5 | 500 |

Weights are a documented brand adjustment (Material ships 400/500). The scale token emits **size,
line-height and letter-spacing only** — never `font-weight` — so the weight column above is usage
guidance and components choose `font-medium` / `font-semibold` / `font-bold` themselves. The hero `h1`
is then not a token exception: it uses display-large plus `font-extrabold` and the existing gradient,
recorded in the guide as the single place both departures are allowed.

### D4. Shape

Material's shape scale replaces Tailwind's default radius scale, so `rounded-*` always means a Material
value: `xs` 4, `sm` 8, `md` 12, `lg` 16, `xl` 28, `full` 9999 px.

Component shapes: buttons and icon buttons `full`; chips `sm`; cards, popovers, image frames `md`;
dialogs `xl`. The bare `rounded` utility is not used (it resolves to `sm`, which is easy to misread).

### D5. Elevation

Five levels, defined in `tokens.css`; the site uses 0–3. Shadows are built from `crust` (not black) plus
a neutral `on-surface` tint at 3–6 %, because Catppuccin's dark flavors swallow plain black shadows.

- 0 — page surfaces, top app bar, filled cards.
- 1 — elevated cards (project cards).
- 2 — the accent popover / menu.
- 3 — the mobile navigation dialog.

Elevation is never expressed as a hand-written `box-shadow` in a component.

### D6. Interaction states

State layers are one implementation, not per-component improvisation: a `.state-layer` class adds an
`::after` overlay in `currentColor` with `border-radius: inherit`, driven by `--md-sys-state-*`.

- hover 0.08, focus-visible 0.10, pressed 0.10, dragged 0.16.
- Applied to buttons, icon buttons, chips, menu items, navigation links and interactive cards.
- Focus ring: 2 px `on-surface`, 2 px offset, 2 px radius — guaranteed contrast in both flavors, because
  the accent cannot carry it (see D2). The accent may add a decorative outer halo, never the only ring.
- Selection: `primary-container` background with `on-surface` text.
- Ripple is deliberately not implemented: it fights the GSAP personality and doubles reduced-motion
  handling. State layers alone give Material's feedback.

### D7. Motion

- Durations: 100 (state changes), 200 (small transitions), 300 (surfaces, dialogs), 500 (entrances).
- Easings: `standard` `cubic-bezier(0.2, 0, 0, 1)`, `emphasized` `cubic-bezier(0.2, 0, 0, 1)`,
  `emphasized-decelerate` `cubic-bezier(0.05, 0.7, 0.1, 1)`.
- GSAP reveals use `emphasized-decelerate`, 500 ms, existing stagger.
- Theme flavor changes are instant, not animated (a cross-fade between flavors looks muddy).
- The global `prefers-reduced-motion` rule stays authoritative.

### D8. Icons

Inline SVG only, `currentColor`, 24×24 viewBox, 2 px stroke, round caps and joins, 20 or 24 px rendered.
No filled/outline mixing in one context. Icon-only controls require `aria-label` and `title`.

### D9. Layout

The existing `section-container` widths (max 72 rem at xl) and Tailwind breakpoints stay. Spacing uses
Tailwind's 4 px grid with a documented allowed rhythm: 4, 8, 12, 16, 24, 32, 48, 64. Section rhythm stays
`py-16 sm:py-24`. No new grid system: sections use flex/grid as they do today, with spacing from the
rhythm.

### D10. Component kit

File names are fixed so later plans can rely on them.

| Component | Contract |
|---|---|
| `AppButton.vue` | `variant: filled \| tonal \| outlined \| text` (filled), `size: sm \| md \| lg` (md), `to?`, `href?`, `type`, `disabled?`, `block?`, icon slot. Heights 32/40/48, shape full, label-large, state layer. Filled = `on-surface` bg + `surface` text; tonal = `primary-container` + `on-surface`; outlined = `surface` + `outline` border + `on-surface`; text = `on-surface` on transparent. Never a solid accent behind text. Replaces `GradientButton`. |
| `AppIconButton.vue` | `label` **required**, `to?`, `href?`, `type`, `selected?`, `variant: standard \| filled \| tonal`. 44×44 hit target, shape full, icon in `on-surface` / `on-surface-variant` (never accent). Backs theme toggle, locale switch, accent trigger, nav trigger, social links. |
| `AppChip.vue` | `label`, `href?`, `selected?`, `variant: assist \| filter`. Height 32, shape sm, label-large. Rest = `outline` border + `on-surface-variant`; selected = `primary-container` + `on-surface` plus a check icon (never accent text alone). Replaces `TagChip`. |
| `AppCard.vue` | `variant: filled \| elevated \| outlined`, `interactive?`, `as?`, default slot. Shape md, padding 16/24. Interactive hover = state layer + `outline` border; an accent border is decoration only. Backs project cards, skill groups, experience entries, contact block. |
| `AppDialog.vue` | `open`, `label`; slots. Scrim, `surface-container-high`, shape xl, elevation 3, focus trap, Escape, focus restore, body scroll lock, `aria-modal`. Replaces the hand-rolled mobile nav panel. |
| `AppTopBar.vue` | Sticky header: `surface` at 85 % + backdrop blur, hairline `outline-variant`, no elevation. One documented exception to "elevation 0 has no border". |
| `AppDivider.vue` | 1 px `outline-variant`. |
| `SectionHeading.vue` | Restyled, same API: eyebrow becomes label-large uppercase `on-surface-variant`; heading uses headline-medium/large by `level`, `on-surface`. The shimmer and accent-colored heading are removed. |
| `ProjectArt.vue` | Frame restyled: shape md, `outline-variant` border, `surface-container-low` fill, honest placeholder label in `on-surface-variant`. |
| `SocialIconLink.vue` | Keeps its file; rendered on `AppIconButton`. |
| `ThemeToggle.vue`, `LocaleSwitcher.vue`, `AccentPicker.vue` | Logic unchanged; markup moves onto `AppIconButton`; the accent popover keeps `role="dialog"` with `aria-pressed` swatches (a real `role="menu"` would owe arrow-key semantics this plan does not add) and is restyled as a Material menu surface: elevation 2, shape md, `surface-container-high`, list-style swatch rows with state layers. |

`TypewriterText.vue`, `CustomCursor.vue` and the GSAP directives stay as-is. `GradientButton.vue` is
deleted once every call site uses `AppButton`.

### D11. Personality layer

Kept, and written into the guide as the documented brand layer over Material: typewriter, custom cursor,
GSAP scroll reveals, project placeholder art, the brand mark.

Hero: the headline becomes `on-surface`; the accent moves to a decorative glow **behind** it (an
`aria-hidden` element), so the h1 never depends on an accent that measures 2.3:1 in Latte. Gradient text
is removed everywhere, including the hero and the About bio links.

Removed as well: shimmer on section headings. Material's type and color roles carry those, and the
shimmer is the main thing that makes the current pages read as generic AI portfolio styling.

The About bio links (`bio-link-osu`, `bio-link-catppuccin`) keep their class names, because they are
embedded in the locale HTML and this plan does not touch content. Their scoped CSS loses the hex
gradients and becomes a normal link on a token: `text-on-surface` with `underline decoration-primary`,
accent reserved for the decoration, not a second body-text color. No locale edit, no script exemption.

### D12. Accessibility

Contrast ≥ 4.5:1 for body and ≥ 3:1 for large text in both flavors; the accent is never a text, icon or
focus color (D2); state and selection are never conveyed by color alone (underline weight, check icon,
filled container); focus-visible ring always present in `on-surface`; hit targets ≥ 44×44 for icon-only
controls; every control has an accessible name; `aria-current` stays on the current navigation item;
reduced motion honoured. The guide states these as acceptance criteria, not aspirations.

### D13. The guide

`docs/design/style-guide.md`, living:

1. Principles (Catppuccin is the palette, Material 3 is the language, content outranks decoration).
2. Tokens: color roles table, type scale table, shape, elevation, state, motion — with the Mocha/Latte
   differences spelled out.
3. Component catalogue: anatomy, variants, sizes, states, and the exact classes for each.
4. Patterns: section composition, card grids, forms (none yet), navigation, dialogs.
5. Do / don't with short code examples.
6. Checklist for adding a component: token-only values, both flavors, keyboard, focus, reduced motion,
   SSR safety, tests.

`AGENTS.md` gains one line pointing at the guide, and the guide wins over any older component rule.

### D14. Enforcement

A new `scripts/check-style-tokens.ts`, run as part of `pnpm lint:check` after ESLint:

- fails on `#hex`, `rgb(`, `hsl(`, `oklch(` anywhere under `src/` except `src/styles/tokens.css`;
- fails on Tailwind arbitrary color utilities (`bg-[…]`, `text-[…]`, `border-[…]`, `from-[…]`, …);
- fails on `ctp-*` palette utilities in `src/components/`, `src/views/` and `src/App.vue` (allowed only
  in `src/style.css`);
- fails on accent-as-text utilities — `text-primary`, `text-accent`, `fill-primary`, `stroke-primary`,
  `fill-accent`, `stroke-accent` — in components, views and sections. Backgrounds and borders may use
  the accent for decoration (`bg-accent`, `border-accent`); `bg-primary-container` and
  `text-on-primary-container` are the allowed tinted forms);
- fails if a required role is missing from `tokens.css` (the check holds the expected role list).

`index.html`'s pre-JS `theme-color` values are the only hex outside the token file and are excluded by
path. The script is a guard against drift, not a build blocker for content.

### D15. Migration order

Tokens → type scale → shape/elevation/state → `AppButton`/`AppIconButton`/`AppChip` → `AppCard` →
top bar/dialog/menu → sections (hero, about, skills, projects, experience, contact) → project pages →
404/footer → guide → enforcement. One commit per step, gate green at each, no route or content change in
this plan.

### D16. Preconditions

Both this plan and the home-composition plan are written against `main` **after plan 04 merges**.
`ProjectsSection` (`limit`/`level`), `ProjectCard`, `ProjectArt` and the current project pages exist only
on `feat/content-and-assets` today; starting the design-system work before that branch lands means
restyling files that are not on `main` yet. The execution order is 04 → 05 (design system) → 06 (home
composition) → 07 (ops).

## What this leaves to the builder

- Exact type-scale rem conversions and the shadow alpha values for the two flavors.
- Which card variant each section uses (rule of thumb: elevated for project cards, outlined for
  experience, filled for contact).
- GSAP timing values inside the documented ranges.
- Test names and selectors; the plan states the assertions, not the code.

## Deliberately not covered here

The home page composition — merging Skills, Projects (preview), Experience and Contact onto `/` and
deleting their routes — has its own short design (`home-composition.md`), because it changes URLs, nav,
sitemap and specs rather than visual language.
