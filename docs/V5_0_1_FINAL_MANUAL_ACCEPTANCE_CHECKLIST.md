# AlgoLens v5.0.1 — Consolidated Acceptance Checklist (Auth, Email, CAPTCHA & Isolated Registration)

**Purpose:** Single consolidated manual acceptance procedure covering public policy routes, existing non-destructive authentication/CAPTCHA verification, email delivery, and isolated new-account registration, OTP, recovery, resend, RLS, export, and deletion acceptance.

**Critical Safety Guardrails:**
- Do **not** perform mass email sending, quota exhaustion tests, or destructive operations against existing production accounts.
- Do **not** temporarily toggle public production registration (`Allow new users to sign up`) ON just to test new-account flows on the live public site. Perform new-account signup, RLS isolation, export, and disposable deletion tests **only** in an **authorized isolated Supabase test environment** (or staging branch).
- Only test non-destructive existing-account flows on `https://algolens-ezc.pages.dev` using an **existing authorized owner/test account**.

---

## 1. Public Policy, Navigation & Accessibility Verification (Live Preview / Production Frontend)

| # | Scenario | Expected Outcome | Status & Notes |
|---|---|---|---|
| 1 | **Public Access to `/#/terms`, `/#/privacy`, `/#/support`** | Accessible without signing in; direct URL load, browser refresh, and Back/Forward navigation work cleanly without mounting `AppShell` or exposing dashboard/user data. | [ ] |
| 2 | **Protected Route Isolation** | Visiting `/#/dashboard`, `/#/profile`, `/#/account/security`, or `/#/workspace/sorting/bubble-sort` while signed out redirects cleanly to `/#/login?returnTo=...` with zero protected-content flash. | [ ] |
| 3 | **Consistent Policy Links in Auth Flows** | `/#/login`, `/#/signup`, `/#/forgot-password`, `/#/verify` display working links to Privacy & Data Notice, Terms of Use, and Support. | [ ] |
| 4 | **Themes, Mobile Viewports & Keyboard Navigation** | `/#/terms`, `/#/privacy`, and `/#/signup` render cleanly in Developer Dark and Clean Light themes at `320px` / `390px` mobile widths with zero horizontal overflow; all links/checkboxes/buttons are keyboard-reachable (`Tab`, `Enter`, `Space`). | [ ] |
| 5 | **Official Provider Privacy Links** | External links on `/#/privacy` (Supabase, Cloudflare, Turnstile, Google, jsDelivr) open cleanly in new tabs (`noopener noreferrer`) and resolve to official policies. | [ ] |
| 6 | **Registration-Disabled State (`VITE_AUTH_SIGNUP_ENABLED=false`)** | `/#/signup` shows closed notice + links to Sign in, Terms, and Privacy; no signup form or Turnstile signup calls are permitted. | [ ] |

---

## 2. Existing Authentication, Email & Live CAPTCHA Verification (Non-Destructive Owner Account)

*Verified baseline as of December 16, 2026:* Turnstile remains enabled and **server-side CAPTCHA enforcement has been verified for password login** (`HTTP 400` / `captcha_failed` when `captcha_token` is missing or invalid). All remaining endpoint, OTP, recovery, resend, and delivery checks stay open below until executed and recorded.

| # | Scenario | Expected Outcome | Status & Notes |
|---|---|---|---|
| 7 | **Password Login Server-Side CAPTCHA Enforcement** | Attempting `/auth/v1/token?grant_type=password` without a valid `captcha_token` is rejected server-side (`HTTP 400` / `captcha_failed`). | [x] Verified prior to / as of Dec 16, 2026 |
| 8 | **Existing Password Login UI & Persistence** | Turnstile renders cleanly, password login succeeds, session restores across reload (`sessionStorage` default; `localStorage` when "Stay signed in" checked), and user lands on `/#/dashboard`. | [ ] |
| 9 | **Email OTP Login (`shouldCreateUser: false`) & CAPTCHA** | Existing account receives 6-digit code (`{{ .Token }}`, 600s expiry) and signs in; unregistered address does **not** create an account and returns neutral error (`Sign-in failed. Check your details and try again.`). Server rejects missing/invalid `captcha_token` on `signInWithOtp`. | [ ] |
| 10 | **Password Recovery (`/#/forgot-password` → `/#/reset-password`) & CAPTCHA** | Turnstile token is required and resets after submit; server rejects missing/invalid `captcha_token` on `recover`; neutral message displayed; recovery email opens `/#/reset-password`; password updates cleanly (with optional sign-out of other sessions). | [ ] |
| 11 | **Verification / OTP Resend & 60s Cooldown & CAPTCHA** | `OTPInput` displays `Resend code in 60s` countdown, prevents premature clicks, requires fresh Turnstile check after cooldown reaches 0, server rejects missing/invalid `captcha_token` on resend, and delivers fresh 6-digit code. | [ ] |
| 12 | **Rate-Limit (`429`) & SMTP Failure Error Handling** | On rate-limit/resend-interval rejection, UI displays `"Too many verification attempts. Please wait a moment before trying again."` and resets Turnstile token cleanly; SMTP errors never leak host, port, credentials, or stack traces (`normalizeAuthError`). | [ ] |
| 13 | **Email Template Rendering & Spam-Folder Guidance** | `confirm-signup.html`, `magic-link-otp.html`, `reset-password.html`, and `email-change.html` render cleanly in light/dark mail clients, and UI prompts users to check spam/junk folders. | [ ] |
| 14 | **Cached-Client Migration (`v5.0.0` → `v5.0.1`)** | Existing `v5.0.0` client receives `algolens-shell-v5.0.1` via network-first HTML navigation or `Update Ready` / `Reload` banner in `AuthLayout` (`controllerchange` reload), preserving local projects/preferences. | [ ] |

---

## 3. Isolated Registration, Email Delivery, RLS & Deletion Acceptance (Authorized Isolated Environment Only)

Run **only** in an isolated staging/test Supabase project where signup is enabled for authorized disposable test accounts (after owner/advisor policy and eligibility approvals):

| # | Scenario | Expected Outcome | Status & Notes |
|---|---|---|---|
| 15 | **Signup Eligibility & Policy Acceptance Controls** | Visible 18+ eligibility statement shown; 18+ self-attestation, Terms acceptance, Privacy acknowledgment, and optional cloud sync checkboxes all start **unchecked**; missing any required checkbox blocks submission accessibly with zero API calls; account creation succeeds with optional cloud sync unchecked (`syncConsent === 'disabled'`). | [ ] |
| 16 | **Isolated Signup CAPTCHA & Backend Hook Enforcement** | Server rejects `/auth/v1/signup` and `signInWithOtp` (`shouldCreateUser: true`) when `captcha_token` is missing/invalid (`HTTP 400` / `captcha_failed`), and `algolens_before_user_created` rejects missing confirmations or outdated policy versions on direct API requests. | [ ] |
| 17 | **Registration Confirmation (Password Signup)** | Signup succeeds (`needsVerification: true`), confirmation email arrives within 60s, both 6-digit `{{ .Token }}` and `{{ .ConfirmationURL }}` establish an active verified session only after confirmation, and `user_policy_acceptances` contains `eligibility_18_plus`, `terms`, and `privacy` rows with server-generated `accepted_at`. | [ ] |
| 18 | **Registration Confirmation (OTP Without Password)** | `signInWithOtp` (`shouldCreateUser: true`) sends 6-digit code; entering code verifies and activates the new account. | [ ] |
| 19 | **Multi-Provider External Email Delivery** | Test delivery to at least 2 independent external mailboxes (e.g., Gmail + Outlook/Proton/university address); record arrival latency and Inbox vs. Spam placement (see Gmail SMTP risks in `V5_0_1_EMAIL_ACCEPTANCE_CHECKLIST.md`). | [ ] |
| 20 | **Email Change Flow (`AccountSettingsPage`)** | Updating email sends verification to the new address; account email remains unchanged until verified. | [ ] |
| 21 | **New-Account Data Isolation (RLS)** | Verify two disposable accounts (`User A`, `User B`) cannot read/modify each other's `profiles`, `user_preferences`, `user_algorithm_progress`, `user_saved_algorithms`, `user_learning_activity`, or `avatars` storage objects. | [ ] |
| 22 | **JSON Data Export (`AccountSettingsPage`)** | Exported JSON contains masked email, profile metadata, progress, bookmarks, activity, recent workspaces, and preferences—and contains **no** raw email, passwords, OTPs, or session tokens. | [ ] |
| 23 | **Live `delete-account` Equivalence & Disposable Account Deletion** | Confirm deployed `delete-account` Edge Function matches repo `handler.ts`/`security.ts` and `ALLOWED_ORIGINS` includes `https://algolens-ezc.pages.dev`; then verify 15-min recent-auth check (`reauth_required`), password/OTP re-verification with Turnstile, `DELETE_MY_ACCOUNT` confirmation, single-use challenge execution, `auth.users` + 5-table cascade + `avatars` cleanup, and active browser cache clearing. | [ ] |
