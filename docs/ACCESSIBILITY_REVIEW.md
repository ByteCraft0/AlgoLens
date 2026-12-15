# Accessibility Review

## 1. Verified Accessibility Controls

- **Semantic Landmarks & Headings**: All routes use `<h1>` page titles, `<header>`, `<nav aria-label="...">`, `<main>`, and `role="tablist"` / `role="tab"` with `aria-selected`.
- **Keyboard & Focus Management**:
  - Global `Ctrl/Cmd + K` shortcut opens Search Modal and restores focus to `prevFocusRef` on close.
  - Mobile sidebar drawer closes on `Escape`.
  - P06 Race Arena and P07 Code Studio expose accessible `aria-label` controls for timeline scrubbing, breakpoint line toggling (keyboard-usable without mouse gutter clicks), and draft deletion.
- **Reduced Motion**: `ThemeContext` / `SettingsContext` respect `reducedMotion` and `motionIntensity` preferences.
- **Non-Color-Only Indicators**: Oracle statuses (`PASS` / `FAIL`), breakpoints, and timeline steps include text/icon labels alongside color.

## 2. Limitations

- Automated jsdom tests verify roles, labels, and keyboard interactions; full screen-reader (NVDA/VoiceOver) and live browser contrast checks are recommended as part of manual Gate C acceptance.
