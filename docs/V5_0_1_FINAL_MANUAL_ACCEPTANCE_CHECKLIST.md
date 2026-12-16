# AlgoLens v5.0.1 — Final Manual & Controlled Registration Acceptance Checklist

**Critical Safety Guardrails:**
- Do **not** perform mass email sending, quota exhaustion tests, or destructive operations against existing production accounts.
- Do **not** temporarily toggle public production registration (`Allow new users to sign up`) ON just to test new-account flows on the live public site. Perform new-account signup, RLS isolation, export, and disposable deletion tests in an **authorized isolated Supabase test environment** (or staging branch).
- Only test non-destructive existing-account flows on `https://algolens-ezc.pages.dev` using an **existing authorized owner/test account**.

---

## 1. Public Policy, Navigation & Accessibility Verification (Live Preview / Production Frontend)

| # | Scenario | Expected Outcome | Pass/Fail & Notes |
|---|---|---|---|
| 1 | **Public Access to `/#/terms`, `/#/privacy`, `/#/support`** | Accessible without signing in; direct URL load, browser refresh, and Back/Forward navigation work cleanly without mounting `AppShell` or exposing dashboard/user data. | [ ] |
| 2 | **Protected Route Isolation** | Visiting `/#/dashboard`, `/#/profile`, `/#/account/security`, or `/#/workspace/sorting/bubble-sort` while signed out redirects cleanly to `/#/login?returnTo=...` with zero protected-content flash. | [ ] |
| 3 | **Consistent Policy Links in Auth Flows** | `/#/login`, `/#/signup`, `/#/forgot-password`, `/#/verify` display working links to Privacy & Data Notice, Terms of Use, and Support. | [ ] |
| 4 | **Themes, Mobile Viewports & Keyboard Navigation** | `/#/terms`, `/#/privacy`, and `/#/signup` render cleanly in Developer Dark and Clean Light themes at `320px` / `390px` mobile widths with zero horizontal overflow; all links/checkboxes/buttons are keyboard-reachable (`Tab`, `Enter`, `Space`). | [ ] |
| 5 | **Official Provider Privacy Links** | External links on `/#/privacy` (Supabase, Cloudflare, Turnstile, Google, jsDelivr) open cleanly in new tabs (`noopener noreferrer`) and resolve to official policies. | [ ] |
| 6 | **Registration-Disabled State (`VITE_AUTH_SIGNUP_ENABLED=false`)** | `/#/signup` shows closed notice + links to Sign in, Terms, and Privacy; no signup form or Turnstile signup calls are permitted. | [ ] |

---

## 2. Existing Authentication & Live CAPTCHA Verification (Non-Destructive Owner Account)

| # | Scenario | Expected Outcome | Pass/Fail & Notes |
|---|---|---|---|
| 7 | **Existing Password Login** | Turnstile renders cleanly, password login succeeds, session restores across reload (`sessionStorage` default; `localStorage` when "Stay signed in" checked), and user lands on `/#/dashboard`. | [ ] |
| 8 | **Email OTP Login (`shouldCreateUser: false`)** | Existing account receives 6-digit code and signs in; unregistered address does **not** create an account and returns neutral error (`Sign-in failed. Check your details and try again.`). | [ ] |
| 9 | **Password Recovery (`/#/forgot-password` → `/#/reset-password`)** | Turnstile token is required and resets after submit; neutral message displayed; recovery link opens `/#/reset-password`; password updates cleanly. | [ ] |
| 10 | **Verification Email Resend & 60s Cooldown** | `OTPInput` displays `Resend code in 60s` countdown, prevents premature clicks, requires fresh Turnstile check after cooldown, and delivers fresh code. | [ ] |
| 11 | **CAPTCHA Enforcement Across Applicable Auth Endpoints** | Verify server-side Supabase `captcha_failed` (HTTP 400) rejection for missing/invalid `captcha_token` not only on `/auth/v1/token?grant_type=password`, but also on OTP (`signInWithOtp`), recovery (`recover`), resend, and isolated signup endpoints. | [ ] |
| 12 | **Cached-Client Migration (`v5.0.0` → `v5.0.1`)** | Existing `v5.0.0` client receives `algolens-shell-v5.0.1` via network-first HTML navigation or `Update Ready` / `Reload` banner in `AuthLayout` (`controllerchange` reload), preserving local projects/preferences. | [ ] |

---

## 3. Controlled New-Account Acceptance Plan (Authorized Isolated Environment Only)

Run **only** in an isolated staging/test project where signup is enabled for authorized disposable test accounts (after policy/eligibility approvals):

| # | Scenario | Expected Outcome | Pass/Fail & Notes |
|---|---|---|---|
| 13 | **Signup Policy Acknowledgment Controls** | Terms acceptance and optional cloud sync checkboxes start **unchecked**; submitting without accepting Terms shows accessible error and makes zero API calls; account creation succeeds with optional cloud sync unchecked. | [ ] |
| 14 | **Email Verification Before Activation** | Both password signup and OTP signup require 6-digit code / confirmation link before establishing an active session (`needsVerification: true`). | [ ] |
| 15 | **External Email Delivery Across Providers** | Test delivery to at least 2 independent external mailboxes (e.g., Gmail + Outlook/Proton/university address); record arrival latency and Inbox vs. Spam placement. | [ ] |
| 16 | **New-Account Data Isolation (RLS)** | Verify two disposable accounts (`User A`, `User B`) cannot read/modify each other's `profiles`, `user_preferences`, `user_algorithm_progress`, `user_saved_algorithms`, `user_learning_activity`, or `avatars` storage objects. | [ ] |
| 17 | **JSON Data Export (`AccountSettingsPage`)** | Exported JSON contains masked email, profile metadata, progress, bookmarks, activity, recent workspaces, and preferences—and contains **no** passwords, OTPs, or session tokens. | [ ] |
| 18 | **Disposable Account Deletion (`AccountSecurityPage`)** | Verify 15-min recent-auth check (`reauth_required` if stale), password/OTP re-verification with Turnstile, `DELETE_MY_ACCOUNT` confirmation, single-use challenge execution, `auth.users` + 5 table cascade + `avatars` cleanup, and active browser cache clearing. | [ ] |
