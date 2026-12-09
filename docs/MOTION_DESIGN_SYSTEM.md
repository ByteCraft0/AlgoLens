# AlgoLens — Motion Design System ("The Instrument Bench")

**Version:** 5.0.0
**Last Updated:** 2026-12-09
**Design Principles:** Precision over ornament, interruptibility by construction, deterministic frame authority, and accessible reduced-motion equivalence.

---

## 1. Core Architectural Rules

1. **Deterministic Frame Authority:** Algorithm execution engines (`VisualizationEngine.js`, domain engines in `src/algorithms/*`) own authoritative state transitions, comparison/swap counters, active code lines, and reversible step history (`prevStep`, `goToStep`, scrubbing). Visual transitions strictly follow the current frame and never alter step counts or delay playback controls.
2. **Interruptibility First:** Spatial transitions (CSS FLIP transforms, inspector resizing, mode tabs, modal overlays) cancel stale `requestAnimationFrame` handles, timeouts, and active transitions immediately on rapid stepping, scrubbing, tab switches, or `Escape` dismissal.
3. **Composited Properties & Zero Idle Loops:** Animations target `transform`, `opacity`, and `stroke-dashoffset` (`pathLength="1"`). Hover/focus curriculum previews execute finite `1`-iteration sequences (no infinite idle loops).
4. **Honest Counters:** `AnimatedCounter` is strictly restricted to decorative curriculum summary totals (`OverviewPage` summary counters); active algorithm execution telemetry (`ExecutionStatsPanel`, step counters) always renders authoritative instant tabular numbers (`tabular-nums`).
5. **High-Frequency Restraint:** Keyboard-triggered actions (`Ctrl+K` command palette input focus, step arrow shortcuts, tab focus) receive immediate state focus without blocking delay.

---

## 2. Motion Tokens (`src/styles/index.css`)

| Token | Value | Intended Role |
| :--- | :--- | :--- |
| `--ease-instrument` | `cubic-bezier(0.22, 1, 0.36, 1)` | Signature exponential instrument ease-out for FLIP swaps, previews, and overlays |
| `--ease-out` | `cubic-bezier(0.23, 1, 0.32, 1)` | Tactile press/hover feedback and tab transitions |
| `--ease-in-out` | `cubic-bezier(0.77, 0, 0.175, 1)` | Balanced symmetric curve |
| `--ease-tactile` | `cubic-bezier(0.34, 1.45, 0.64, 1)` | Controlled tactile spring feel for discrete settle cues |
| `--duration-press` | `100ms` | `.algolens-press` active scale down (`scale(0.97)`) |
| `--duration-tooltip` | `150ms` | Small popover / inline hints |
| `--duration-hover` | `175ms` | Hover lift gated via `@media (hover: hover) and (pointer: fine)` |
| `--duration-toggle` | `220ms` | State switches and toggle transitions |
| `--duration-tab` | `200ms` | Mode & inspector tab transitions (`.algolens-tab-indicator` runs at `170ms`) |
| `--duration-dialog` | `240ms` | Dialog entrance (`.algolens-overlay-in` / `.algolens-panel-in`) |
| `--duration-inspector` | `280ms` | Resizable inspector width transition (disabled during live pointer dragging for 1:1 tracking) |
| `--duration-morph` | `420ms` | Structural morphing ceiling (Bars <-> Cells morph executes crisp `170ms`) |
| `--duration-chart` | `750ms` | Complexity asymptotic path reveal |

---

## 3. Motion Preferences & Accessibility (`src/hooks/`)

- **`useReducedMotion()` (`src/hooks/useReducedMotion.js`):** Synchronizes OS `(prefers-reduced-motion: reduce)` media query changes with user settings (`SettingsContext`).
- **`useMotionPreference()` (`src/hooks/useMotionPreference.js`):** Exposes three user-selectable tiers in `SettingsModal`:
  - `reduced`: Sets `reducedMotion: true`, scales JS motion durations to `0ms` (`scaleDuration(ms) -> 0`), sets CSS `.reduced-motion` overrides (`animation: none !important; transition: none !important;` across `.algolens-stagger-item`, `.algolens-overlay-in`, `.algolens-panel-in`, `.algolens-mode-morph`, `.algolens-tab-indicator`, and `.is-previewing *`).
  - `standard`: Default balanced instrument motion (`shouldAnimate: true`).
  - `expressive`: Enables full expressive curriculum preview cues while preserving frame-accurate stepping.
- **`useInterruptibleAnimation()` (`src/hooks/useInterruptibleAnimation.js`):** Tracks active timeouts, animation handles, and `requestAnimationFrame` loops; cancels all tracked work automatically via `cancelAll()`, on `visibilitychange` (`document.visibilityState === 'hidden'`), and on component unmount.

---

## 4. Shared Primitives (`src/components/ui/MotionPrimitives.jsx`)

- **`AnimatedIcon`:** Variants for `'play-pause'`, `'copy'`, `'restart'`, `'expand'`, `'chevron'`, `'theme'`, and `'menu'`.
- **`AnimatedLogo`:** Original geometric AlgoLens SVG emblem with optional mount/interaction animation.
- **`AnimatedCounter`:** Smooth count-up used strictly on static curriculum totals, bypassing interpolation (`instant` or `reducedMotion`).
- **`RevealText` & `StaggerGroup`:** Selective hero entrance and bounded stagger (`stepMs = 36`, `maxItems = 8`) so lower grid items never stall interaction.
- **`WorkspaceSkeleton`:** Non-layout-shifting skeleton loader supporting `'workspace'` and `'editor'` (code panel) variants.
