# AlgoLens Authentication Architecture (P01.1)

**Product Version:** 5.0.0
**Status:** Implemented (External Supabase provider configuration pending owner setup)

---

## 1. Architectural Overview

AlgoLens preserves its **open-access, local-first educational philosophy** while introducing **optional managed authentication and account personalization** powered by Supabase Auth, PostgreSQL with Row Level Security (RLS), private Supabase Storage, and a protected Deno Edge Function (`delete-account`).

- **Zero mandatory login wall:** Guests retain full access to all 184 curriculum entries, 185 workspaces, 920 multi-language reference files, 9 comparison laboratories, local learning progress, and local bookmarks.
- **Zero-cost Guest bootstrap:** `src/auth/supabaseClient.js` dynamically imports `@supabase/supabase-js` only when public Supabase configuration exists AND either a stored session token or an authentication callback URL parameter is present. Unauthenticated guests never download the Supabase SDK on initial load.
- **Static hosting & HashRouter compatibility:** Preserves `HashRouter` and relative `./` asset paths for GitHub Pages deployment.

---

## 2. Supported Authentication Methods (Email-Exclusive)

AlgoLens exclusively supports email-based authentication and keeps phone/SMS authentication permanently disabled to avoid recurring SMS delivery costs.

| Method | Supabase API | Notes |
|---|---|---|
| Email + password signup | `auth.signUp({ email, password, options })` | Gated by `VITE_AUTH_SIGNUP_ENABLED` (default `false`) and server-side Supabase signup settings; supports email confirmation OTP/link |
| Email OTP signup (passwordless) | `auth.signInWithOtp({ email, options: { shouldCreateUser: true } })` | Gated by `VITE_AUTH_SIGNUP_ENABLED` (default `false`); sends 6-digit OTP / verification link |
| Email + password sign-in | `auth.signInWithPassword({ email, password })` | Surfaces unconfirmed email as verification step |
| Email OTP sign-in | `auth.signInWithOtp({ email, options: { shouldCreateUser: false } })` | Prevents silent account creation on login |
| OTP verification | `auth.verifyOtp({ email, token, type })` | Unified accessible 6-digit `OTPInput` |
| Email password recovery | `auth.resetPasswordForEmail(email, { redirectTo })` | PKCE/recovery callback to `/reset-password` |
| Session revocation | `auth.signOut({ scope })` | Supports `'local'`, `'others'`, `'global'` |

### Frontend Registration Gate vs. Supabase Server-Side Enforcement

- **Frontend gate (`src/auth/authConfig.js`):** `getAuthMethodConfig()` sets `signupEnabled` to `true` only when Supabase is configured AND `VITE_AUTH_SIGNUP_ENABLED === 'true'` (default `false`). When `false`, `SignupPage.jsx` disables account creation controls and renders a restricted-registration notice, and `LoginPage.jsx` / `ForgotPasswordPage.jsx` omit registration links.
- **Server-side requirement:** Because client-side route/UI guards cannot block direct `POST /auth/v1/signup` HTTP requests to Supabase Auth, **Supabase Dashboard → Authentication → Providers → Email → "Allow new users to sign up"** must remain **disabled** while public registration is restricted, with **Confirm email** enabled, **Phone** provider disabled, and **Enable anonymous sign-ins** disabled.

---

## 3. HashRouter + PKCE Callback Handling

Because AlgoLens uses `HashRouter` (`#/login`, `#/workspace/...`), `detectSessionInUrl` is explicitly set to `false` in `createClient(...)`. Instead:

1. `parseAuthCallbackFromUrl()` in `src/auth/authService.js` distinguishes genuine auth callback parameters (`?code=`, `?token_hash=`, `#access_token=`, `#error_description=`) from ordinary `HashRouter` routes.
2. `AuthRouteCoordinator` in `src/App.jsx` pauses fallback route redirection while `isInitializing && pendingUrlCallback` is true so `<Navigate to="/" replace />` never strips `#access_token=...` before processing.
3. `processAuthCallback()` exchanges PKCE `code` via `exchangeCodeForSession()`, verifies `token_hash` via `verifyOtp()`, cleans callback parameters via `window.history.replaceState`, and routes recovery callbacks to `/reset-password`.
4. `sanitizeReturnTo()` validates all `returnTo` query parameters against open redirects (internal `/` paths only, rejecting `//`, external schemes, `javascript:`, and auth loops).

---

## 4. Session Persistence ("Stay signed in")

`src/auth/sessionStorageAdapter.js` implements an explicit **Stay signed in** toggle:

- **Unchecked (default — shared-device privacy):** Persists tokens only in `sessionStorage` and clears any stale keys in `localStorage`.
- **Checked (Stay signed in):** Persists tokens in `localStorage` across browser restarts and clears `sessionStorage` copies.
- **Policy timing & mode switching:** Pre-login policy selection (`migrateExisting: false`) establishes the target storage scope before tokens are persisted and clears stale keys in the alternate scope. When an authenticated user toggles Stay signed in from `/account/security` (`migrateExisting: true`), active session keys are atomically moved to the newly selected scope and removed from the previous scope so zero duplicate copies remain.
- **Cross-tab synchronization:** `AuthProvider` listens to `window` `storage` events on `localStorage` so signing out or switching accounts in another tab clears or updates active `'local'` sessions cleanly.
- **Browser trade-off disclosure:** Client-side JavaScript-accessible storage is required for pure static hosting (GitHub Pages) without a custom BFF server; browser session-restore features may preserve `sessionStorage` across crash/tab recovery, and closing a browser does not trigger an instant server-side logout request.
- **No password persistence:** Plaintext passwords are never stored in any storage scope.

---

## 5. Authentication State & Account Isolation

`src/auth/AuthProvider.jsx` manages deterministic states (`initializing`, `guest`, `authenticating`, `verification_required`, `authenticated`, `refreshing`, `session_expired`, `unavailable`, `error`):

- Uses `AbortController` to cancel in-flight profile/sync calls when switching accounts or signing out.
- Scopes local progress, activity, recent workspaces, and bookmarks by `userId` (`::acct:<userId>`) in `src/services/storageService.js`.
- Wipes private account-scoped cache and in-memory profile/avatar URLs on sign-out while preserving independent Guest learning records.

---

## 6. Personalized Dashboard & Time-Aware Greeting

- `src/hooks/useTimeBasedGreeting.js` maps the user's **local device clock** (zero GPS/location permissions) across exact boundaries:
  - `05:00–11:59`: `Good morning`
  - `12:00–16:59`: `Good afternoon`
  - `17:00–20:59`: `Good evening`
  - `21:00–04:59`: `Welcome back`
- Updates automatically on exact boundary timers, `visibilitychange`, `focus`, sign-in/out, and display-name edits.
- `src/components/dashboard/TimeOfDayIllustration.jsx` provides 4 original theme-adaptive SVG illustrations without overriding the user's manual Dark/Light theme choice.
