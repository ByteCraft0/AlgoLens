---
name: AlgoLens
description: Visualize. Understand. Implement. — Interactive computer science learning laboratory and IDE-inspired algorithm workbench.
colors:
  obsidian-canvas: "#0D1117"
  charcoal-card: "#141920"
  slate-panel: "#161B22"
  charcoal-hover: "#1C2128"
  border-subtle: "#2B313A"
  border-crisp: "#30363D"
  ink-primary: "#E6EDF3"
  ink-muted: "#8B949E"
  light-canvas: "#F3F5F8"
  light-surface: "#FFFFFF"
  light-border: "#CBD5E1"
  light-border-card: "#D0D7DE"
  light-ink-primary: "#0F172A"
  light-ink-muted: "#475569"
  accent-cyan: "#22D3EE"
  accent-cyan-light: "#0284C7"
  accent-indigo: "#818CF8"
  accent-teal-light: "#0D9488"
  status-finalized: "#34D399"
  status-comparison: "#FBBF24"
  status-swap: "#F472B6"
  status-error: "#F87171"
  category-searching: "#38BDF8"
  category-two-pointers: "#2DD4BF"
  category-strings: "#A78BFA"
  category-trees: "#4ADE80"
  category-hashing: "#FB923C"
  category-graphs: "#FB7185"
  category-advanced: "#E879F9"
typography:
  display:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
    fontSize: "1rem"
    fontWeight: 600
    lineHeight: 1.35
    letterSpacing: "-0.015em"
  title:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 600
    lineHeight: 1.4
    letterSpacing: "-0.01em"
  body:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "0em"
  label:
    fontFamily: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
    fontSize: "0.6875rem"
    fontWeight: 500
    lineHeight: 1.3
    letterSpacing: "0.02em"
rounded:
  xs: "3px"
  sm: "4px"
  md: "6px"
  lg: "8px"
  xl: "12px"
  full: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "20px"
components:
  button-primary:
    backgroundColor: "{colors.ink-primary}"
    textColor: "{colors.obsidian-canvas}"
    typography: "{typography.title}"
    rounded: "{rounded.lg}"
    padding: "6px 12px"
  button-primary-hover:
    backgroundColor: "{colors.light-surface}"
  card-surface:
    backgroundColor: "{colors.charcoal-card}"
    textColor: "{colors.ink-primary}"
    rounded: "{rounded.xl}"
    padding: "16px"
  badge-category:
    backgroundColor: "{colors.slate-panel}"
    textColor: "{colors.accent-cyan}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "2px 8px"
  nav-item-active:
    backgroundColor: "{colors.charcoal-hover}"
    textColor: "{colors.accent-cyan}"
    typography: "{typography.body}"
    rounded: "{rounded.lg}"
    padding: "8px 12px"
  input-search:
    backgroundColor: "{colors.slate-panel}"
    textColor: "{colors.ink-primary}"
    typography: "{typography.body}"
    rounded: "{rounded.xl}"
    padding: "12px 16px"
---

# Design System: AlgoLens

## Overview

**Creative North Star: "The Instrument Bench"**

AlgoLens blends a modern CS learning platform, a developer IDE, and an interactive CS laboratory. Neutral obsidian, charcoal, and graphite surfaces keep the visualization canvas, telemetry, and code primary.

The bento-grid Overview and simplified navigation are the current foundation—refining spacing, density, typography, accessibility, and domain motion without regressing to oversized heroes or repetitive sidebars.

**Key Characteristics:**
- Hybrid educational platform + developer IDE + interactive CS laboratory
- Neutral dark surfaces paired with an independently legible light theme
- Selective category accents and SVG illustrations on educational hub cards
- Predominantly neutral, technical algorithm workspaces
- Purposeful, interruptible motion decoupled from deterministic execution

## Colors

Tokens live in `src/styles/index.css`, `tailwind.config.js`, and `src/styles/categoryTheme.js`.

### Primary
- **Signal Cyan** (`accent-cyan` / `accent-cyan-light`): Active nav states, links, timeline accent, focus cues, Sorting hub.
- **Inspector Indigo** (`accent-indigo`): Inspected visualizer state (`●`) and Monaco active-line marker.

### Secondary
- **Category Accents** (`category-searching`, `category-two-pointers`, `status-finalized`, `category-strings`, `status-comparison`, `category-trees`, `category-hashing`, `category-graphs`, `category-advanced`): Educational hub badges, icon wells, SVG strokes, and subtle corner tints.
- **Execution States**: Finalized (`status-finalized`), Comparison (`status-comparison`), Swap/Modify (`status-swap`), Error (`status-error`), paired with geometric badges.

### Neutral
- **Dark:** Canvas (`obsidian-canvas`), Bento cards (`charcoal-card`), modals/sidebars (`slate-panel`), hover (`charcoal-hover`), borders (`border-subtle`, `border-crisp`), text (`ink-primary`, `ink-muted`).
- **Light:** Paper (`light-canvas`), cards/sidebar (`light-surface`), borders (`light-border`, `light-border-card`), ink (`light-ink-primary`, `light-ink-muted`), AA accents (`accent-cyan-light`, `accent-teal-light`).

### Named Rules
**The Neutral Workbench Rule.** Keep workspaces and inspectors neutral; reserve canvas color for active execution states.

**The Anti-Slop Gradient Rule.** Avoid excessive purple/cyan gradients, generic AI gradient cards, glowing borders, heavy glassmorphism, nested card clutter, and weak contrast.

**The Dual-Mode Legibility Rule.** Tune light mode independently for AA contrast; never leave dark-mode muted ink or low-contrast accents on light surfaces.

## Typography

**Display & Body Font:** `Inter` with OS sans fallbacks (`-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif`)
**Mono / Label Font:** `JetBrains Mono` with OS monospace fallbacks (`ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`)

**Character:** Audited from `index.html`, `src/styles/index.css`, and `tailwind.config.js`: AlgoLens loads zero external font CDNs and bundles no font binaries, relying on local or system fallbacks for offline rendering.

### Hierarchy
- **Display** (`700`, `24px`, line-height `1.2`, tracking `-0.025em`): Compact Overview and Explorer headings.
- **Headline** (`600`, `16px`, line-height `1.35`, tracking `-0.015em`): Section headers, featured hub titles, lab titles.
- **Title** (`600`, `14px`, line-height `1.4`): Primary controls, panel titles, modal headers.
- **Body** (`400`, `13px`, line-height `1.5`): Explanations, descriptions, navigation items (`max-w-2xl` readable prose width).
- **Label** (`500`, `11px`, line-height `1.3`, tracking `0.02em`, monospace): Badges, step counters, operation metrics, uppercase sidebar labels (`10px`).

### Named Rules
**The Offline-First Type Rule.** Avoid external font dependencies; prefer local or system stacks.

**The Long-Label Readability Rule.** Long curriculum titles (*Linked Structures*, *Advanced Algorithms*) must wrap cleanly without clipping against counts or icons.

## Layout

Sticky `56px` header (`h-14`), collapsible left sidebar (`240px` expanded / `68px` collapsed on desktop; slide-over mobile drawer), and `1280px` (`max-w-7xl`) asymmetric bento container.

- **Bento Dashboard:** Compact time-aware personalized greeting & time-of-day illustration with live inventory strip (no oversized hero), 8-column hub matrix (2 featured wide + 8 compact illustrated cards + Comparison Labs strip), and 4-column personal rail (Continue Learning, local/synced Learning Progress + 12-week Daily Activity Heatmap, Learning Resources).
- **Simplified Navigation:** Sidebar groups **LEARN** (Overview, Algorithm Library, Learning Roadmap, My Progress, Saved Algorithms), **LABORATORIES** (Comparison Laboratory), and **RESOURCES** (Complexity Reference, About, Settings), with header breadcrumbs, global `SearchModal`, and right-aligned `AccountMenu` (guest Sign in / authenticated profile popover). Planned labs (`P02–P07`) must not appear operational.
- **Universal IDE Workspace:** Dominant visualization canvas, resizable/collapsible inspectors, consistent `SourceCodePanel`, persistent `PlaybackControls` with timeline scrubbing, contextual input config, `ExecutionStatsPanel`, and `EducationalDetailsPanel`, preserving specialized engines.
- **Performance:** Preserve `React.lazy` + `Suspense` route splitting and lazy Monaco/WASM loading; avoid layout shifts, rerender churn, and idle loops.

## Elevation & Depth

Surfaces rely on **tonal layering** and `1px` borders (`border-subtle`, `border-crisp`, `light-border`) rather than heavy shadows or glass effects.

### Shadow Vocabulary
- **Resting (`shadow-sm`):** `0 1px 2px 0 rgba(0, 0, 0, 0.05)` on Bento cards and playback bars.
- **Interactive Hover (`shadow-md`):** `0 4px 6px -1px rgba(0, 0, 0, 0.1)` with `-2px` lift.
- **Modal Overlay (`shadow-2xl`):** `0 25px 50px -12px rgba(0, 0, 0, 0.25)` over `bg-black/70`.

### Named Rules
**The Tonal Separation Rule.** Establish depth with surface luminance steps and `1px` borders, never glowing rings or heavy glassmorphism.

## Shapes

- **Corner Scale:** `12px` (`xl`) cards/modals/playback; `8px` (`lg`) buttons/nav/wells; `6px` (`md`) badges; `4px` (`sm`) quick-links; `3px` (`xs`) heatmap cells; `9999px` (`full`) progress tracks.
- **Non-Color State Geometry:** Pair state colors with geometric badges and stroke patterns—Inspected (`●`, solid `1.5px`), Comparing (`?`, solid `1.5px`), Swap/Modify (`⇄`, dashed `2 2`), Finalized (`✓`, solid `1.5px`).

## Components

- **Buttons:** `8px` radius; primary CTA uses `ink-primary` on dark (`slate-900` on light) with `6px 12px` padding; transport controls use `8px` padding with disabled and `:focus-visible` states.
- **Chips & Badges:** `6px` radius monospace `AccentBadge` (`2px 8px`) with subtle category tints.
- **Cards:** `12px` radius `BentoCard` (`charcoal-card` / `light-surface`), `1px` border, `14px–16px` padding.
- **Inputs & Scrubber:** Recessed `slate-panel` inputs (`8px–12px` radius); `6px` (`h-1.5`) cyan timeline slider.
- **Navigation:** Sticky `56px` header with breadcrumbs and search; collapsible sidebar (`240px`/`68px`), mobile drawer, cyan active state.
- **Motion & Interaction Grammar:** Replace generic identical fade-ins (`algolens-fade-up`) and idle loops (`algolens-node-pulse`) with CSS/SVG-first, interruptible, reduced-motion-safe (`0.01ms`) motion per domain—sorting swaps/shifts, searching boundary sweeps, pointer rerouting, tree rotations, graph traversals, DP cell transitions, recursion stack frames, non-looping hub previews, reversible nav/inspector transitions, coordinated dialogs, and synchronized playback—without altering engine frame counts.

## Do's and Don'ts

### Do:
- **Do** keep algorithm workspaces neutral and technical, reserving color for semantic states and category hub accents.
- **Do** pair state colors with non-color geometric symbols (`●`, `?`, `⇄`, `✓`), keyboard navigation, and AA contrast in both themes.
- **Do** use CSS, SVG, and existing browser capabilities for responsive, interruptible motion.
- **Do** validate with Impeccable (`critique`, `audit`, `polish`, `layout`, `typeset`, `colorize`) and reviewed Emil Kowalski skills (`find-animation-opportunities`, `choreograph`, `animation-performance`, `gestures`, `interrupt-ui`, `mobile-native`, `learn-taste`).

### Don't:
- **Don't** regress to oversized hero banners or repetitive multi-category sidebars.
- **Don't** use excessive purple/cyan gradients, generic gradient cards, glowing borders, heavy glassmorphism, or nested card clutter.
- **Don't** run continuous idle animations, delay frequent actions, or add external font CDNs or large animation packages.
- **Don't** expose planned labs (`P02–P07`) as operational tools or inject live-mode/telemetry into production builds.
