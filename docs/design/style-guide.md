# Design style guide (Material 3 + Catppuccin)

Living guide for this portfolio. Material 3 is the design language; Catppuccin (Mocha/Latte) is the only palette. If a component and this guide disagree, change the guide and the token/component together.

## 1. Principles
- **Catppuccin is the palette, Material 3 is the language.** Roles/tokens come from Material 3; values come from Catppuccin variables.
- **One system.** Raw values live in `src/styles/tokens.css` only. Components/views use role utilities (`bg-surface-container`, `text-on-surface-variant`), not `ctp-*` and not hex.
- **Content outranks decoration.** The site keeps its personality (typewriter, GSAP reveals, custom cursor, hero glow, project art) but no decorative treatment may reduce readability or contrast.
- **Accent is decoration, not meaning/text.** The runtime accent (`--accent`, 14 Catppuccin accents) may tint containers/borders/glows/brand marks. It must not be used for body text, icon color, solid text backgrounds, or the only focus/selection/current cue.

## 2. Tokens

### Color roles (D2)
Defined as `--md-sys-color-*` in `src/styles/tokens.css`. Defaults = Mocha (`:root`), overrides = `.latte`.

| Material role | Mocha | Latte |
|---|---|---|
| primary | `var(--accent)` | `var(--accent)` |
| on-primary | `--catppuccin-color-crust` | `--catppuccin-color-base` |
| primary-container | `color-mix(in oklab, var(--accent) 24%, surface0)` | `color-mix(in oklab, var(--accent) 22%, base)` |
| on-primary-container | `text` | `text` |
| secondary / on-secondary | `blue` / crust | `blue` / base |
| secondary-container / on-secondary-container | mix(blue 24%, surface0) / text | mix(blue 22%, base) / text |
| tertiary / on-tertiary | `teal` / crust | `teal` / base |
| tertiary-container / on-tertiary-container | mix(teal 24%, surface0) / text | mix(teal 22%, base) / text |
| error / on-error | `red` / crust | `red` / base |
| error-container / on-error-container | mix(red 24%, surface0) / text | mix(red 22%, base) / text |
| surface / on-surface | `base` / `text` | `base` / `text` |
| surface-variant / on-surface-variant | `surface0` / `subtext1` | `surface0` / `subtext1` |
| surface-container-lowest | `crust` | `mantle` |
| surface-container-low | `mantle` | `crust` |
| surface-container | `surface0` | `surface0` |
| surface-container-high | `surface1` | `surface1` |
| surface-container-highest | `surface2` | `surface2` |
| outline / outline-variant | `surface2` / `surface1` | `surface2` / `surface1` |
| scrim | mix(crust 60%, transparent) | mix(crust 32%, transparent) |

Notes:
- Container ramp is monotonic away from the page; Mocha gets lighter upward, Latte gets darker upward.
- `on-primary` exists for role completeness but is not used for real text on solid accent (accent text is forbidden).

**Accent usage (acceptance criteria):** no `text-primary`/`text-accent`, no accent icons, no solid accent behind text, no accent-only focus ring/selection/current cue. Allowed: `primary-container` tints, decorative borders/underlines/glows/brand mark. Selection uses `primary-container` + `on-surface`.

**Two text colors only (acceptance criteria):** text is `on-surface` or `on-surface-variant`; hierarchy comes from type size/weight, never a third tint (`subtext0/overlay*` are not text roles).

### Type scale (D3)
Inter Variable for all roles; JetBrains Mono only for code/monospace numerals. Tailwind utilities: `text-display-large` … `text-label-small`. Tokens emit size/line-height/letter-spacing only (no font-weight).

| Role | Size / line / tracking (px) | Weight guidance |
|---|---:|---:|
| display-large | 57 / 64 / -0.25 | 700 (hero may use 800) |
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

### Shape (D4)
`rounded-xs` 4, `sm` 8, `md` 12, `lg` 16, `xl` 28, `full` 9999px. Buttons/icon buttons `full`; chips `sm`; cards/popovers/image frames `md`; dialogs `xl`.

### Elevation (D5)
`shadow-elevation-0..5` (use 0–3). Shadows use Catppuccin `crust`/`text` tints (no plain black). Level 0: page/top bar/filled cards. 1: elevated cards. 2: popovers/menus. 3: dialogs.

### State and motion (D6/D7)
- `.state-layer` adds a `currentColor` overlay (`::after`) with hover/focus/pressed opacities `0.08/0.10/0.10`.
- Focus ring: 2px `on-surface`, offset 2px, radius 2px (global). Accent may add decorative halo only.
- Durations: 100/200/300/500ms. Easings: standard/emphasized `cubic-bezier(0.2,0,0,1)`, emphasized-decelerate `cubic-bezier(0.05,0.7,0.1,1)`. Respect `prefers-reduced-motion`.

## 3. Components

| Component | Contract / classes |
|---|---|
| `AppButton` | `variant`: filled(`bg-on-surface text-surface`) / tonal(`bg-primary-container text-on-surface`) / outlined(`border-outline bg-surface text-on-surface`) / text(`text-on-surface`); sizes sm/md/lg = h-8/10/12 rounded-full `text-label-large`; supports `to`/`href`/`type`/`disabled`/`block`. |
| `AppIconButton` | required `label` (aria-label+title), 44×44 min (`size-11`), rounded-full, variants standard/filled/tonal, icon uses currentColor (never accent). |
| `AppChip` | h-8 rounded-sm `text-label-large`; rest `border-outline text-on-surface-variant`; selected/filter `bg-primary-container text-on-surface` + check icon; `href` renders external link. |
| `AppCard` | variants filled(`bg-surface-container`) / elevated(`bg-surface-container-low shadow-elevation-1`) / outlined(`bg-surface-container-lowest border-outline-variant`), rounded-md p-4/6, optional `interactive` state-layer. |
| `AppDialog` | `open`, `label`, `closeLabel` (both translated — never hardcode a dialog string), optional `panelId`; scrim `bg-scrim`, panel `bg-surface-container-high rounded-xl shadow-elevation-3`, focus trap + Escape + focus restore + body scroll lock; `anchored` for the inline anchored panel. |
| `AppTopBar` | sticky `bg-surface/85` + blur + `border-b border-outline-variant`, no elevation. |
| `SectionHeading` | eyebrow `text-label-large uppercase text-on-surface-variant` with primary rule; heading `text-headline-* text-on-surface font-bold`. |
| `ProjectArt` | `aspect-video rounded-md border-outline-variant bg-surface-container-low`; placeholder uses on-surface-variant label/body text. |

## 4. Patterns
- **Sections:** `section-container` + `py-16 sm:py-24`; section headings use `SectionHeading` (level 1 on route pages, level 2 on home per plan 06).
- **Cards:** project cards elevated+interactive; skill groups filled; experience entries outlined; contact container filled.
- **Navigation:** top app bar with four in-page anchors (About/Skills/Experience/Contact → home `#hash`) plus one real route (Projects). On `/`, the current item follows `useActiveSection` (hero/about/skills/projects/experience/contact); on other routes only the matching route is current (a project detail counts as Projects). Current styling is `text-on-surface` with a primary underline — not accent text — so the accent stays decorative and the cue remains readable across all accents/flavors. Mobile nav is an anchored `AppDialog` panel.
- **Dialogs/popovers:** accent picker is a dialog/popover surface (`surface-container-high`, elevation 2, shape md) with `aria-pressed` swatches. Every dialog gets its `label` and `closeLabel` from the locale files.
- **Anchored dialogs:** the mobile nav is `AppDialog` in `anchored` mode — an inline panel under the top bar. It keeps the modal contract (focus trap, Escape, focus restore, body scroll lock) and therefore declares `aria-modal="true"`, even though the page behind stays pointer-reachable. That is deliberate and is the one place the declaration is broader than the visual gating; do not copy it to a surface that neither traps focus nor locks scroll.

## 5. Do / don't

Do:
```vue
<AppButton variant="filled">Contact</AppButton>
<AppChip :label="skill" />
<div class="bg-surface-container text-on-surface-variant">...</div>
```

Don't:
```vue
<button class="bg-accent text-white">Contact</button> <!-- accent text/solid accent -->
<span class="text-ctp-subtext0 text-xs">meta</span> <!-- ctp + 3rd text tint -->
<div class="bg-[#1e1e2e]">...</div> <!-- raw color -->
```

## 6. Checklist for a new component
- Values come from tokens/role utilities only (no hex/rgb/hsl/oklch, no `ctp-*` in components/views).
- Uses `on-surface` / `on-surface-variant` for text; accent is decoration only.
- Works in Mocha and Latte and with all accents (containers/borders stay visible).
- Keyboard reachable, visible `on-surface` focus ring, hit target >= 44×44 for icon-only controls.
- `prefers-reduced-motion` respected; no animation-only meaning.
- SSR/prerender safe (no `window/document` at module scope; no client-only rendering).
- Add/update e2e or script guard when behavior/contract matters.
