# Application Routing & Guard Architecture (`P02.1`)

## 1. Public vs. Protected Route Partition (`src/App.jsx`)

- **Public Routes (never mount `AppShell` or curriculum bundles):**
  - `/login` (`LoginPage`)
  - `/signup` (`SignupPage` — gated by `VITE_AUTH_SIGNUP_ENABLED`)
  - `/verify` (`VerifyPage`)
  - `/forgot-password` (`ForgotPasswordPage`)
  - `/reset-password` (`ResetPasswordPage`)
  - `/auth/callback` (`AuthCallbackPage`)
  - `/privacy` and `/support` (`PrivacyPage`)

- **Mandatory Protected Routes (`ProtectedRoute` -> `AppShell`):**
  - `/` -> redirects to `/dashboard`
  - `/dashboard` (`OverviewPage` / `DashboardPage`)
  - `/algorithms` & `/library` (`AlgorithmLibraryPage`)
  - `/algorithms/:category` (`CategoryExplorerPage`)
  - `/algorithms/:category/:algorithm` -> redirects to `/workspace/:category/:algorithm`
  - `/learning` & `/progress` (`ProgressPage`)
  - `/resources` (`LearningResourcesPage`) & `/resources/:resource` (`ResourceDetailPage`)
  - `/roadmap`, `/complexity`
  - `/labs` (`LaboratoriesPage`), `/labs/:lab` (lab redirect), `/compare` (`ComparisonArenaPage`)
  - `/saved` (`SavedAlgorithmsPage`)
  - `/settings` & `/account/settings` (`AccountSettingsPage`), `/account/security` (`AccountSecurityPage`)
  - `/profile` (`ProfilePage`)
  - `/help` & `/about` (`AboutPage`)
  - All **185** existing `/workspace/*` and `/strings/*` routes preserved identically under `HashRouter`.

## 2. Deep-Link Restoration & Failure Handling

1. Pending session bootstrap renders `AppInitializationLoader` with zero protected-content flashes.
2. Unauthenticated navigation to any protected route redirects to `/login?returnTo=<encoded path+search>`; post-login navigates to `sanitizeReturnTo(returnTo)` (default `/dashboard`).
3. When Supabase is unconfigured or unreachable, `ProtectedRoute` renders `auth-unavailable-screen` with `retrySessionInit()` instead of falling back to guest access.
4. `AppShell` tracks `location.key` scroll offsets in a bounded `Map` (`<= 40` keys): forward navigation resets scroll to `0`; `POP` Back/Forward restores the prior scroll offset inside `<main>`.
