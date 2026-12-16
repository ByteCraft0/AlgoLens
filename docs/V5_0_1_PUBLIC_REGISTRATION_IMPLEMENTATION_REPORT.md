# AlgoLens v5.0.1 — Public Registration & Cloudflare Turnstile Implementation Report

**Status:** Local implementation and automated verification complete. Production deployment, live Supabase CAPTCHA enforcement, and public registration remain **disabled** pending owner review and staged rollout gates.

## 1. Summary & Scope

AlgoLens v5.0.1 is a controlled production maintenance update on branch `feature/v5.0.1-public-registration-security` from approved baseline `aff8a305d4c7d9a0da348a4d4aa43fe987a5845a` (`v5.0.0`). It prepares AlgoLens for reliable, abuse-resistant public email registration with zero additional recurring infrastructure cost (Cloudflare Pages Free + Cloudflare Turnstile Free + Supabase Free + existing Gmail custom SMTP).

All 184 canonical algorithms, 185 interactive workspaces, 920 educational implementations/APIs, 5 standalone native libraries (`5.0.0`), 18 laboratories, 1,004 challenges, 36 hardware-instrumented algorithms, 10 WebAssembly pilots, Developer Studio, Java production restrictions, and existing user accounts/sessions remain completely preserved. Application metadata (`package.json`, `package-lock.json`, `AboutPage.jsx`, `experimentExport.js`, `swPolicy.js`, and `public/sw.js`) is consistently versioned as `5.0.1` (`algolens-shell-v5.0.1`).

## 2. Architectural Decisions

### 2.1 Zero-Dependency Official Explicit Turnstile Integration

- **Decision:** Integrate Cloudflare Turnstile directly via its official explicit-rendering browser API (`https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit`) in `src/auth/turnstileLoader.js` and `src/components/auth/TurnstileWidget.jsx` instead of adding a third-party React wrapper package.
- **Justification:** Adds zero npm dependencies, zero supply-chain surface, and zero initial-bundle impact (loaded only inside lazy auth route chunks and injected on demand only when CAPTCHA is enabled). Provides full lifecycle control for React 18 StrictMode, theme synchronization (`dark` / `light`), `reset()` after single-use consumption, `remove()` on unmount, timeout/error retry, and deterministic Vitest mocking (`setTurnstileApiForTests`).

### 2.2 Fail-Closed Configuration & Staged Rollout Gate

- **Decision:** Introduce `src/auth/captchaConfig.js` with `VITE_TURNSTILE_SITE_KEY` and `VITE_AUTH_CAPTCHA_ENABLED`.
- **Fail-Closed Guarantees:**
  - When `VITE_AUTH_CAPTCHA_ENABLED=false`, CAPTCHA is explicitly disabled (supports Rollout Step 1 and emergency CAPTCHA rollback).
  - When `VITE_AUTH_CAPTCHA_ENABLED=true` OR `VITE_TURNSTILE_SITE_KEY` is non-empty (without an explicit `'false'` flag), CAPTCHA enforcement is active in both the UI and `authService.js`.
  - If CAPTCHA is enabled with a missing, malformed, secret-like, or invalid-flag configuration—or if a Cloudflare dummy test sitekey (`1x00000000000000000000AA`, etc.) is detected on a non-local production hostname—`getCaptchaConfig()` sets `misconfigured: true`, UI forms disable submission and render an alert, and `authService.js` refuses to call Supabase. Authentication controls never silently bypass configured CAPTCHA protection.
  - `scripts/public-build-config.mjs` explicitly allowlists only `VITE_TURNSTILE_SITE_KEY` and `VITE_AUTH_CAPTCHA_ENABLED` and validates their syntax before Vite emits production assets. Any `VITE_*` secret variable fails the build.

### 2.3 Supabase SDK v2 (`@supabase/supabase-js@2.120.0` / `@supabase/auth-js`) Audit

Direct inspection of `node_modules/@supabase/auth-js/dist/module/GoTrueClient.js` and `lib/types.d.ts` established exact `captchaToken` support:

| Auth Operation | SDK Method | `captchaToken` Supported? | Implementation in `src/auth/authService.js` |
|---|---|---|---|
| Email + Password Signup | `auth.signUp` | Yes (`options.captchaToken`) | `signUpWithEmailPassword` |
| Email OTP Signup | `auth.signInWithOtp` | Yes (`options.captchaToken`) | `signUpWithEmailOtp` (`shouldCreateUser: true`) |
| Email + Password Login | `auth.signInWithPassword` | Yes (`options.captchaToken`) | `signInWithEmailPassword` |
| Email OTP Login | `auth.signInWithOtp` | Yes (`options.captchaToken`) | `requestEmailOtp` (`shouldCreateUser: false` strictly enforced) |
| Resend Verification (`signup` / `email_change`) | `auth.resend` | Yes (`options.captchaToken`) | `resendVerificationCode` |
| Resend OTP Login (`email`) | `auth.signInWithOtp` | Yes (`options.captchaToken`) | `resendVerificationCode` (`shouldCreateUser: false`) |
| Password Recovery | `auth.resetPasswordForEmail` | Yes (`options.captchaToken`) | `requestPasswordResetEmail` |
| Session Reauth (Password) | `auth.signInWithPassword` | Yes (`options.captchaToken`) | `reauthenticateSessionWithPassword` |
| Session Reauth (OTP) | `auth.signInWithOtp` | Yes (`options.captchaToken`) | `requestSessionReauthOtp` (`shouldCreateUser: false`) |
| Verify 6-digit OTP | `auth.verifyOtp` | `@deprecated` on email OTP; GoTrue `/verify` does not require CAPTCHA | `verifyOtpCode` (no unused parameter sent) |
| Update Password / Email | `auth.updateUser` | No (`PUT /user` does not accept `captchaToken`) | `updateAccountPassword`, `updateAccountEmail` |
| Session Refresh / Callback / Sign Out | `getSession`, `exchangeCodeForSession`, `setSession`, `signOut` | No | Preserved unchanged |

### 2.4 Single-Use Token Lifecycle, Resend Cooldown & Anti-Enumeration

- Every Turnstile token is single-use on Supabase Auth endpoints. `LoginPage`, `SignupPage`, `ForgotPasswordPage`, `OTPInput` (resend), and `AccountSecurityPage` (reauth) immediately clear and reset the Turnstile widget after every submission (whether it succeeds or fails), and synchronous `submittingRef` / `resendingRef` guards prevent duplicate double-click requests.
- `OTPInput` default resend cooldown was aligned from `30s` to `60s` to match Supabase Auth's configured 60-second email resend interval, with 10-minute (`600s`) expiration instructions.
- When `requestEmailOtp` or `resendVerificationCode` (`shouldCreateUser: false`) receives `"Signups not allowed for otp"` or `"User not found"` from Supabase, `normalizeOtpLoginError` returns `'Sign-in failed. Check your details and try again.'` so OTP login neither falsely claims registration is closed nor exposes unregistered email addresses.
- No passwords, OTPs, Turnstile tokens, or email contents are logged.

### 2.5 Content Security Policy (`public/_headers`)

- Root `/*` CSP was updated strictly on `script-src` and `frame-src` to permit `https://challenges.cloudflare.com`:
  - `script-src 'self' 'wasm-unsafe-eval' blob: https://challenges.cloudflare.com;`
  - `frame-src 'self' blob: https://challenges.cloudflare.com;`
- Pre-clearance is disabled on `AlgoLens-Production`, so `connect-src` remains unchanged (`'self' https://*.supabase.co wss://*.supabase.co https://cdn.jsdelivr.net`).
- No global wildcards (`*`), `'unsafe-inline'` scripts, or `'unsafe-eval'` were added to root CSP.
- `/sandboxes/python-sandbox*` and `/sandboxes/java-sandbox*` retain their isolated `default-src 'none'` / `connect-src 'none'` policies unchanged.

## 3. Environment Variable Reference

| Variable | Visibility | Default | Purpose & Security Notes |
|---|---|---|---|
| `VITE_SUPABASE_URL` | Public | `""` | Supabase project HTTPS URL. |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Public | `""` | Supabase publishable or legacy `anon` public key. |
| `VITE_AUTH_EMAIL_ENABLED` | Public | `"true"` | Enables email authentication UI when Supabase is configured. |
| `VITE_AUTH_SIGNUP_ENABLED` | Public | `"false"` | Gates frontend registration UI only; Supabase `"Allow new users to sign up"` toggle is authoritative. |
| `VITE_AUTH_REDIRECT_URL` | Public | `""` | Exact HTTPS origin for auth callbacks (e.g., `https://algolens-ezc.pages.dev`). |
| `VITE_PRIVACY_CONTACT` | Public | `""` | Owner-controlled privacy/support email; required for `signupEnabled` to become `true`. |
| `VITE_TURNSTILE_SITE_KEY` | Public | `""` | Cloudflare Turnstile public site key (`AlgoLens-Production` in prod; official Cloudflare test keys in dev). **Never** put the Turnstile secret key here. |
| `VITE_AUTH_CAPTCHA_ENABLED` | Public | `"false"` | Explicit rollout flag (`"true"` or `"false"`). Must be `"true"` when Turnstile enforcement is active. |
| `VITE_RUNTIME_ASSETS_BASE_URL` | Public | `""` | Optional self-hosted base URL for compiler/interpreter assets. |
| `VITE_BASE_PATH` | Public | `"/"` | Base path (`/` on Cloudflare Pages). |

> **Server-side only (never in `VITE_*`):** Turnstile Secret Key is configured solely in **Supabase Dashboard → Authentication → Attack Protection → Captcha Protection**.
