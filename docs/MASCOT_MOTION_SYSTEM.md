# WebByte Mascot & Motion System (P07.1)

**Asset Type:** Custom layered inline SVG + GPU-composited CSS animations (MIT-licensed original AlgoLens artwork, zero external binary/GIF/video assets)
**Modules:**
- [mascotStateMachine.js](file:///c:/Users/a2301/Desktop/AlgoLens/src/codestudio/mascot/mascotStateMachine.js)
- [WebByteMascot.jsx](file:///c:/Users/a2301/Desktop/AlgoLens/src/codestudio/mascot/WebByteMascot.jsx)
- [WebTransitionOverlay.jsx](file:///c:/Users/a2301/Desktop/AlgoLens/src/codestudio/mascot/WebTransitionOverlay.jsx)
- [MascotStage.jsx](file:///c:/Users/a2301/Desktop/AlgoLens/src/codestudio/mascot/MascotStage.jsx)
- [mascotAnimations.css](file:///c:/Users/a2301/Desktop/AlgoLens/src/codestudio/mascot/mascotAnimations.css)

---

## 1. Visual Identity & Colour Palette

- **Primary Red:** `#C8102E`
- **Deep Blue:** `#123A70`
- **Dark Navy:** `#0A1C35`
- **Black Detailing:** `#080B10`
- **White Eye Lenses:** `#F1F5F9`
- **Silver-White Web Strands:** `#DCE5ED`

WebByte features an original athletic spider-inspired superhero silhouette with a geometric cyber-arachnid chest emblem and transparent background, anchored at the upper-right edge of the Developer Studio viewport.

## 2. Inverted Hanging Pose

WebByte is authored directly in an inverted hanging pose (`viewBox="0 0 400 475"`) using smooth curved Bézier paths, gradients, and refined `#080B10` outlines:
- **Feet & curved boots above head** (`y ≈ 46..96`) tucked near the central web strand (`x = 200`).
- **Knees bent outward** (`x = 112` and `x = 288`) forming a balanced diamond silhouette.
- **Torso** (`y = 204..334`) inverted with waist at top and shoulders below.
- **Head facing downward** (`y = 330..422`) with narrow jaw at top, rounded crown at bottom, and angular white eye lenses facing the viewer.
- **Independently animatable `<g>` layers**: `web-strand`, `character-root`, `torso-group`, `head-group`, `left-eye`, `right-eye`, `left-upper-arm`, `left-forearm`, `left-hand`, `right-upper-arm`, `right-forearm`, `right-hand` (wrist anchor), `left-leg-boot`, and `right-leg-boot`.

## 3. Entrance & Web-Shooting Sequences

### Entrance (Once per `/code-studio` Route Entry)
1. `Hidden` -> `Descending` (480 ms): Mascot & web strand descend from upper-right edge.
2. `Settling` (420 ms): Subtle pendulum sway (`webbyte-pendulum`).
3. `Winking` (360 ms): Right eye (`#right-eye`) compresses naturally into a curved lens (`scaleY(0.15)`) with a slight head tilt while `#left-eye` remains open.
4. `HangingIdle`: Minimal breathing motion (`4.6s ease-in-out infinite`) paused automatically when `document.hidden` is true.

### Run / Submit Cinematic Web-Shooting
1. `PreparingShot` (140 ms): Left hand stays gripping the central web; right arm releases and moves into web-shooting pose; head turns slightly toward the editor.
2. `Shooting` (160 ms): Right wrist (`right-hand-wrist`) fires initial web burst with subtle recoil.
3. `WebExpanding` (300 ms): `WebTransitionOverlay` draws progressive radial strands and curved catenary web segments originating from the exact screen coordinates (`getBoundingClientRect()`) of `right-hand-wrist`.
4. `AwaitingResult` (if worker execution is still running): Displays non-blocking pending badge until execution settles.
5. `RevealingResult` (280 ms) / `Error` / `Cancelled` -> `ReturningToIdle` (220 ms) -> `HangingIdle`.

## 4. Interrupt Safety, Accessibility & Performance

- **Execution Independence**: Code execution never waits on or depends on mascot animations.
- **Lazy Loading**: `MascotStage` is `React.lazy`-loaded inside `CodeStudioPage` so zero mascot SVG/CSS is bundled into the main application entry chunk.
- **Non-Blocking Overlay**: `WebTransitionOverlay` uses `pointer-events-none`, `select-none`, and `aria-hidden="true"`, never intercepting pointer or keyboard input.
- **Motion Preferences**: Respects `prefers-reduced-motion`, `SettingsContext.effectiveReducedMotion`, and the Developer Studio **Mascot Animations: On / Off** switch.
