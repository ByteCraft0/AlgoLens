# WebByte and Pixel motion system — v5.0.0 release candidate

WebByte now uses an original black, electric-blue and cyan mechanical spider design with digital eyes and a web emitter. Pixel is a selectable cyan-violet digital ghost companion; existing animal choices and stored preferences are retained. Both use inline SVG and CSS, with no new dependency introduced by the redesign.

## Architecture

- [Mascot artwork](../src/codestudio/mascot/WebByteMascot.jsx) retains the existing articulated groups, eye targets, emitter reference and accessible interactive hitbox.
- [Stage](../src/codestudio/mascot/MascotStage.jsx) hosts the mascot and measures the emitter for the [web overlay](../src/codestudio/mascot/WebTransitionOverlay.jsx).
- [State machine](../src/codestudio/mascot/mascotStateMachine.js) and [animation CSS](../src/codestudio/mascot/mascotAnimations.css) retain the previous lifecycle.
- [Companion registry](../src/components/companions/companionRegistry.js) and [artwork](../src/components/companions/CompanionSvgArtwork.jsx) provide selectable companions.

## Balanced animation timings

| Sequence | Duration |
| --- | ---: |
| Crawling entrance | 4700 ms |
| Settle | 650 ms |
| Wink | 380 ms |
| Click swing | 2100 ms |
| Upward exit | 2100 ms |
| Prepare shot | 140 ms |
| Shoot | 160 ms |
| Expand web | 300 ms |
| Reveal | 280 ms |
| Return to idle | 220 ms |

The execution lifecycle also handles waiting, cancellation and errors. Animation speed, intensity, idle preferences, reduced motion and non-blocking overlay behavior remain part of the existing system. Execution must not depend on animation completion.

## Acceptance (2026-12-13)

The first targeted test run passed 21 of 22 tests. A malformed hitbox test identifier was corrected in the source, without weakening the tests. The subsequent run passed all 22 tests across three suites. The owner generally confirmed manual acceptance; the supplied screenshot shows Cyber Spider in HangingIdle. Pixel-specific visual evidence and individually recorded animation checks were not supplied. The screenshot shows some overlap with the execution-limit label. React act warnings remain. Final full-suite and production build checks after the correction are pending.

See [asset review](P09_ASSET_AND_LICENSE_REVIEW.md) for remaining redistribution questions.
