# Personal Dashboard & Fixed Application Shell (`P02.1`)

## 1. Fixed Viewport Shell (`AppShell.jsx`, `Header.jsx`, `Sidebar.jsx`)

- **Shell Structure:** `h-dvh h-screen overflow-hidden flex flex-col` outer shell -> persistent `h-14` `<Header>` (`#010409`) -> `flex-1 min-h-0 flex overflow-hidden` body containing fixed left `<Sidebar>` (`#0D1117`, desktop collapse `w-60` / `68px`, mobile drawer) and independently scrollable `<main>` (`overflow-y-auto`).
- **Sidebar Groups:** `LEARN` (Overview, Explore Algorithms, My Learning, Learning Resources), `PRACTICE` (Laboratories, Comparison Arena), `PERSONAL` (Saved Algorithms, Settings, Help & About), and anchored bottom Account section (avatar, display name, `/profile`, `Sign out`).
- **Background Tokens (`src/styles/index.css`):** `#0D1117` primary/sidebar, `#010409` header, `#161B22` elevated cards, `#212830` hover/selected surfaces, `#30363D` subtle borders, `#3D444D` interactive borders — keeping existing text, category, algorithm, and Light-mode palettes intact.

## 2. Personal Dashboard Sections (`src/pages/OverviewPage.jsx`)

1. **Section A — Personalized Greeting:** `PersonalizedGreeting` + local date + `Explore Algorithms` action.
2. **Section B — Daily Progress:** `Activity Today`, `Explored Today`, `Learning Streak`, and `Completed` counts computed strictly from account-scoped storage via `src/services/learningMetrics.js`.
3. **Section C — Continue Learning:** Most recent unfinished workspace (`selectContinueLearning`) or `Start Learning` starter for new accounts.
4. **Section D — Monthly Activity Calendar:** `MonthlyActivityCalendar.jsx` with month navigation, weekday alignment, today highlight, real-record intensity levels, and selected-date inspection.
5. **Section E — Learning Resources:** 4 curated links to `/resources/roadmap`, `/resources/complexity`, `/resources/languages`, and `/resources/patterns`.
6. **Section F — Daily Recommendation:** Deterministic next-step link (`selectDailyRecommendation`) derived solely from real saved/studied records.
