# Dashboard UI Design Rules (Code-Derived)

This document is intentionally derived from **what the dashboard code and CSS implement**, not from README/PATTERNS-style docs.

**Primary sources of truth:**

- `public/dashboard.html` (structure, modules, IDs)
- `public/scripts/dashboard.js` (binding contract, state attributes, preset persistence)
- `public/scripts/debug.js` (theme system, OKLCH token generation, dev overlay)
- `public/styles-lab.css` (dashboard visual system + layout/scroll contract)

## Quick checklist (Do / Don’t)

Do:

- Keep the dashboard as a **one-screen command surface** (no page scroll on desktop).
- Use the surface utilities: `.dash-card.surface`, `.ux-shell`, `.ux-recess` / `.ux-well`, plus `recess-l0..recess-l3`.
- Preserve the **ID contract** in `public/dashboard.html` (the page is ID-driven via `refs`).
- Put card controls in the header using `.dash-card-controls` + `.dash-pill`.
- Make dense modules scroll **internally** (lists/tables), not by expanding page height.

Don’t:

- Don’t introduce new outer padding wrappers/gutters on the dashboard.
- Don’t create “cards inside cards” to form a grid; prefer grouped sections + recesses.
- Don’t rename `#dash-preset` or change its option values without updating preset normalization.
- Don’t remove `:focus-visible` outlines (status bar + dropdowns rely on them).
- Don’t invent new recession colors; choose a `recess-l*` layer.

## Non‑negotiable layout contract (one-screen command surface)

The dashboard is designed as a **viewport-based command surface**:

- **No full-page scrolling** in the default (desktop) layout.
  - The page uses `overflow: hidden` at the root level.
  - The intended scroll container is `.dash-scroll` (internal scrolling only).
- **The app shell is a 3-row grid** on the dashboard:
  - `topbar` (fixed height)
  - main content (`minmax(0, 1fr)`)
  - status bar (`var(--statusbar-h)`) — *not an overlay* on dashboard.

### Responsive exception

At `max-width: 1100px` the dashboard intentionally relaxes the no-scroll rule:

- `.viewport` becomes scrollable (`overflow: auto`).
- `.dash-top-grid` stacks into a single column and allows `overflow: visible`.

## Spacing + density rules (“dashboard as north-star”)

Dashboard-only tokens tighten the layout and reduce padding/gutters:

- `--panel-gap` is reduced (dashboard uses a tighter gap than most pages).
- `--content-pad` is `0` for dashboard command-surface sections.
- Dashboard components favor **dense, grid-first layout** with explicit `min-height: 0` and `overflow` decisions.

Practical rule: if you add new dashboard modules, default to **dense spacing** and avoid introducing new outer padding wrappers.

## Shell + depth system (do not invent new surface styles)

Dashboard styling relies on a small set of surface utilities. Use these instead of creating new “card variants”.

### 1) `.dash-card.surface`

Baseline dashboard card material:

- subtle translucent surface (`rgba(255,255,255,0.70)` base)
- GI (radial) highlight layers
- inset rim highlights
- `min-height: 0` and `overflow: hidden` by default

### 2) `.ux-shell` (unifies adjacent cards)

Used on the top summary group (`.dash-top-grid.ux-shell`):

- applies a shared shell background and padding
- child `.dash-card.surface` gets consistent borders + clipping

Rule: use `.ux-shell` when two or more cards must read as **one unified instrument panel**, not separate floating cards.

### 3) `.ux-recess` and `.ux-well` (recessed panels)

Used for inset regions like:

- `.dash-perf-main` (`.ux-recess recess-l2`)
- the mini funnel container (`.dash-mini-funnel.ux-recess ...`)
- the sources module (`.dash-mini-source.ux-recess ...`)

Rule: if a region is “content inside a card” (charts, dense lists, tables), it usually becomes a **recess** or **well**, not a new card.

### 4) Formal recession layers: `recess-l0` … `recess-l3`

There is an explicit “recession layer system” for consistent darkness.

- Apply `recess-l0`..`recess-l3` on `.ux-recess` / `.ux-well` elements.
- The timeline plot (`.dash-perf-chart.ux-recess`) is called out in CSS comments as the reference.

Rule: don’t hard-code new backgrounds for recessed areas; pick a recession level.

## “Avoid the card grid look”

For dashboard collections (especially analytics sections), the intended pattern is **macOS-like grouped sections**:

- transparent outer containers
- interior modules handle their own recession and dividers

Rule: don’t add extra card borders/shadows to make a “grid of cards inside a card”. Prefer grouped sections + recesses.

## Dashboard card header system

Dashboard cards use a consistent header grammar:

- `.dash-card-head`
  - dense padding
  - subtle metal rim / gradient background
  - bottom border divider
- Title block:
  - `.dash-card-kicker` (mono, uppercase, tight tracking)
  - `.dash-card-title` (compact, heavy)
  - `.dash-card-subtitle` (mono, ellipsized)
- Controls:
  - `.dash-card-controls` is an inline “segmented” container
  - `.dash-pill` is the pill atom
  - `.dash-pill-select` is a select styled as a pill with a custom chevron

Rule: if a dashboard card needs controls, put them **in the header** and use `.dash-card-controls` + `.dash-pill`.

## Typography rules (dashboard-specific)

Dashboard typography is intentionally **compact** and **mono-forward** for labels.

Common label patterns:

- `.dash-subhead-label`: mono, uppercase, high tracking
- `.dash-subhead-meta`: mono, ellipsized, secondary ink

KPI strip patterns:

- `.dash-kpi-label`: mono, uppercase
- `.dash-kpi-value`: large, heavy, tight line-height
- `.dash-kpi-delta`: mono, small, secondary

Rule: when adding new metrics, prefer the KPI grammar instead of ad-hoc font sizes.

## Performance Overview module rules

The “Performance Overview” card is a fixed module composition.

### Preset control

- The preset select is `#dash-preset`.
- The selected preset persists in `localStorage` under the key `dash-preset`.
- Presets are normalized to an allowed set: `last7`, `last30`, `last90`, `thisMonth`, `lastMonth`, `ytd`, `all`.
  - Invalid values fall back to `last30`.

Rule: don’t rename `#dash-preset` or change option values without updating `normalizeDashboardPreset()`.

### KPI strip

- Container `#perf-kpis` uses `.dash-kpi-strip.ux-grid-connector`.
- KPI cells are `.dash-kpi` with `value/label/delta` sub-elements.
- Placeholder loading value is `--`.

Rule: keep KPI cell structure stable; dashboard JS writes directly to IDs like `#perf-applications`.

### Trendline chart

- Host element is `#analytics-timeline`.
- Default chart area is height-constrained (CSS targets `#analytics-timeline` height).
- Legend uses `.dash-perf-legend` and `.dash-legend-item` pills.

Rule: charts should live in fixed-height regions; don’t introduce auto-growing SVGs that force page scroll.

### Mini modules (right column)

Pipeline funnel:

- Container `#mini-funnel-chart` is `.dash-mini-funnel`.
- Stages are `.dash-mini-funnel-stage` with `data-stage` and stage classes:
  - `.is-applied`, `.is-screened`, `.is-interview`, `.is-offer`
- Each stage includes a label, a track, and a metrics pill.

Sources donut:

- Host is `#analytics-sources` with the `.dash-mini-sources-chart` sizing constraints.
- KPI/meta text binds to `#sources-kpi` and `#sources-insight`.

Rule: these mini modules are **tight** and must remain `min-height: 0` / overflow-safe.

## Action Console (“Intervention Command Deck”) rules

The Action Console is a dashboard card with an inset right pane.

### Pane composition

- `.dash-pipeconv-right` is recessed (`.ux-recess recess-l3`).
- Interior sections (onboarding, action plan) are intentionally **borderless** with only top dividers.

### Onboarding progress

- Progress bar:
  - track: `#action-onboard-track` (uses `data-state` to reflect pipeline control state)
  - fill: `#action-onboard-fill` (width set in JS)
- Milestones are `.dash-onboard-step[data-step="..."]`.
  - JS toggles `.is-done` and `.is-next`.

Rule: keep `data-step` keys stable (`agent`, `projects`, `resume`, `linkedin`, `github`, `imap`).

### Activity history list

- The list `#pipeconv-actions` is `.dash-action-list`.
- It is an **internal scroller** (`overflow: auto`) inside the recessed pane.

Rule: do not move the scroll responsibility to the page; lists scroll inside their module.

### Pipeline control state attributes

`dashboard.js` sets `data-control-state` on key elements (e.g. the `.dash-pipeconv` card and pipeline rows in other funnel modules).

Rule: if you add new pipeline-state visuals, key them off `data-control-state` rather than inventing new global classes.

## Status bar rules (dashboard-specific)

The status bar is global UI, but on dashboard it becomes part of the grid.

### Structure

- Root: `.status-bar` (position is overridden to `relative` on dashboard)
- Segments: `.status-bar-segment` and specific segment types:
  - `.sb-data` (Apps/Jobs/Runs/Events)
  - `.sb-next` (Next Steps)
  - `.sb-alerts` (alert icons + alerts dropdown)

### Dropdown patterns

- Dropdowns use `.dropdown-menu` and are hidden via `.dropdown-collapsed`.
- Table dropdowns use `.sb-table-dropdown`:
  - head `.sb-table-head`
  - table `.sb-table` with sticky `thead th`
  - row link style `.sb-row-link`
- List dropdowns (Next Steps, Alerts) use `.card-list` with compact row-like card styling.

Rule: preserve the `id` contract for dropdown anchors (`#apps-btn`, `#apps-dropdown`, etc.). `dashboard.js` toggles these directly.

### Focus-visible / a11y

- Buttons and links in the status bar have explicit `:focus-visible` outlines.
- Table headers are sticky for scanability.

Rule: keep keyboard navigation intact; don’t remove focus styles.

## Popover layer harmonization

On dashboard, popovers/dropdowns/tooltips are harmonized to a darker “popover layer”:

- `.dropdown-menu`, `.profile-dropdown`, tooltips, chart drilldowns, etc. share `--overlay-900` and GI background layers.

Rule: don’t restyle dashboard popovers independently; they’re intentionally unified.

## JS binding rules (dashboard.js contract)

The dashboard is **ID-driven**:

- A large `refs` map uses `document.querySelector()` for specific IDs.
- Changing IDs in `dashboard.html` will silently break rendering.
- Placeholder values are often `--` until data loads.

Rule: treat element IDs in `dashboard.html` as public API for `dashboard.js`.

## Theme system architecture (OKLCH token-based)

The theme system in `debug.js` operates **exclusively at the design-token level**. It never applies CSS filters, hue-rotate, saturate, contrast, brightness, or sepia to rendered surfaces.

### Core principle: token rebinding, not pixel shading

When the user changes a theme parameter, the system:

1. Decomposes the chosen base color into **OKLCH** (Björn Ottosson's perceptual color space).
2. Generates a full token ramp (backgrounds, surfaces, borders, ink, shadows, materials) using **perceptually uniform lightness steps**.
3. Writes the regenerated tokens as inline CSS custom properties on `:root` and `body`.
4. Dispatches a `uca-theme-updated` CustomEvent so modules (e.g. dashboard SVG shadows) can react.

Nothing touches the rendered framebuffer. No global overlay. No blend mode.

### Why OKLCH, not HSL

HSL lightness is non-perceptual: changing hue at the same HSL-L produces wildly different perceived brightness (yellow vs. blue). OKLCH's L channel is calibrated to human vision, so:

- A neutral ramp at H=30° (warm) and H=220° (cool) will have **identical perceived contrast**.
- Ink/text at L=0.15 has the same visual weight regardless of hue.
- Shadows at L=0.06 maintain depth separation across every tint.

This is the architectural fix for "red channel clipping" and "luminance collapse" that plagues HSL-based or CSS-filter-based theming.

### Controls

| Parameter | Range | What it does |
|---|---|---|
| **Base Color** (color picker) | Any hex | Sets the hue and lightness anchor for the neutral ramp. |
| **Accent** (color picker) | Any hex | Sets the primary interactive accent ramp (`--blue-*`). |
| **Secondary** (color picker) | Any hex | Sets the secondary accent ramp (`--cyan-*`). |
| **Tertiary** (color picker) | Any hex | Sets the tertiary accent ramp (`--purple-*`). |
| **Neutral Chroma** (slider) | 50–180 | How much the neutrals are tinted by the base hue. |
| **Warmth** (slider) | -50–50 | Biases the base hue warmer/cooler for neutral tinting. |
| **Hue** (slider) | -180–180 | Rotates the base hue for neutral tinting. |
| **Contrast** (slider) | 70–140 | Changes key-to-fill ratio; impacts shadow depth and separation. |
| **Brightness** (slider) | 70–130 | Acts like an environment dimmer switch; enables near-black themes. |

These are **design-level** controls, not photo-editing controls.

### Token ladder

The system generates these token groups from `deriveBaseTokens()`:

- **Backgrounds** (`--bg-840/880/900`): Offset from base L, with neutralC chroma.
- **Surfaces** (`--surface-800/850/900`): Lighter than bg, chroma tapers toward white.
- **Lines** (`--line-300/600/650/700`): Darker than bg, half chroma.
- **Ink** (`--ink-100..600`): Fixed low L for maximum contrast. Minimal tint.
- **Accents** (`--blue-*`, `--cyan-*`, `--purple-*`): Three UI ramps derived from the color pickers.
- **Shadows** (`--shadow-rgb`, `--shadow-xs..xl`): Very dark, very low chroma. Lightness responds to base brightness.
- **Materials** (`--metal-*`, `--recess-rgb-*`, `--ctl-*-rgb`): Hue-tinted glass/rim tokens.
- **Atmosphere** (`--atmo-hi/lo-*`): Background radial gradient tints.

### Data palette isolation

Semantic data colors are **never modified** by the theme:

- `--good-500` (green), `--danger-500` (red), `--warn-500` (amber)

UI accent ramps (`--blue-*`, `--cyan-*`, `--purple-*`) are theme-controlled.

Chart series that use fixed hex colors (e.g. timeline system colors) are also unaffected.

Rule: never apply global color transforms to chart SVGs. Data colors must maintain their semantic meaning.

### Luminance preservation invariants

The system preserves these relationships regardless of base hue or chroma:

1. **Ink-to-surface contrast**: ink-100 at L≈0.15 against surface-900 at L≈0.99 = ~0.84 ΔL.
2. **Elevation hierarchy**: surface-900 > surface-850 > surface-800 > bg-840 (monotonic L descent).
3. **Shadow depth**: shadow L adapts to base brightness but stays in [0.04, 0.18] range.
4. **Border subtlety**: line tokens sit at fixed L offsets below the background.

Rule: if you add new surface tokens, express them as L offsets from `baseL` in the OKLCH generator, not as hardcoded hex.

### `body.dev-theme-on` CSS class

When the theme is non-default, `body.dev-theme-on` is added. CSS rules keyed to this class override dashboard-specific hardcoded fills (e.g. the Performance/Pipeline card shells) with token-driven values.

Rule: if you add new dashboard panels with fixed light fills, add a `body.page-dashboard.dev-theme-on` override that rebinds to `var(--surface-*)` or `var(--recess-bg-l*)`.

### No CSS filters

The old system applied `hue-rotate()`, `saturate()`, `contrast()`, `brightness()`, and `sepia()` as a CSS filter on `.topbar`, `.viewport`, and `.status-bar`. This has been **removed entirely**.

Rule: never add CSS `filter` transforms for theming. Theming operates on tokens only.
