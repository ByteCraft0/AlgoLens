# AlgoLens v5.0.1 — Controlled Production Rollout Runbook & Rollback Procedure

**Production Target:** `https://algolens-ezc.pages.dev` (Cloudflare Pages)
**Backend:** Supabase Free + Gmail Custom SMTP + Cloudflare Turnstile (`Managed`)
**Current Verified Production Baseline (Commit `245c1da`):**
- Cloudflare Pages production deployment from commit `245c1da` live at `https://algolens-ezc.pages.dev`.
- Turnstile `Managed` widget verified on frontend; Supabase server-side CAPTCHA enforcement enabled and verified on the password endpoint (`HTTP 400` / `captcha_failed` on missing or invalid tokens).
- Existing authentication generally user-confirmed.
- **Public registration remains CLOSED** (`VITE_AUTH_SIGNUP_ENABLED=false` and Supabase `"Allow new users to sign up"` **OFF**).
**Rule:** Every numbered gate requires explicit **Owner Verification & Approval** (and Trusted-Adult/Advisor approval where noted) before advancing. Never treat frontend `VITE_*` flags as server-side security boundaries, and **never** disable Supabase CAPTCHA enforcement while public registration (`Allow new users to sign up`) remains enabled.

---

## 1. Configuration Mismatch & Transition Matrix

| Scenario | Behavior & Security Risk | Mitigation / Required Action |
|---|---|---|
| **Frontend CAPTCHA enabled (`VITE_AUTH_CAPTCHA_ENABLED=true`) while Supabase backend CAPTCHA is OFF** | Frontend renders Turnstile and sends `gotrue_meta_security.captcha_token`, which GoTrue accepts/ignores when backend enforcement is off. **Security Risk:** Direct `/auth/v1/*` API calls without Turnstile still succeed! | Safe *only* temporarily during Gate 2–3 while `Allow new users to sign up` is **OFF** to verify widget rendering & CSP. Never open public signup before enabling Supabase backend CAPTCHA (Gate 5). |
| **Supabase backend CAPTCHA ON while an older `v5.0.0` frontend remains cached** | Cached `v5.0.0` tabs/PWAs send no `captchaToken` and fail login, OTP, recovery, or reauth with `captcha_failed`. | Deploy `v5.0.1` first (Gate 1) with `VITE_AUTH_CAPTCHA_ENABLED=false` so clients pick up the `v5.0.1` service worker (`algolens-shell-v5.0.1`, network-first HTML navigations, `controllerchange` reload, and `AuthLayout` update banner) before enabling Supabase CAPTCHA at Gate 5. |
| **Missing or invalid production `VITE_TURNSTILE_SITE_KEY` (or test sitekey on `algolens-ezc.pages.dev`)** | `getCaptchaConfig()` and `authService.js` fail closed (`misconfigured: true`), blocking auth submissions without silent bypass. | Fix `VITE_TURNSTILE_SITE_KEY` in Cloudflare Pages and redeploy; never bypass CAPTCHA on error. |
| **Existing signed-in browser tabs & installed PWA clients (`v5.0.0` → `v5.0.1`)** | Already-authenticated sessions continue working (`getSession` / token refresh / workspaces do not require Turnstile). However, `v5.0.0`'s installed SW (`algolens-shell-v5.0.0-p0821`) uses cache-first for `index.html`, creating an **unavoidable transition window** until the `v5.0.1` SW installs and activates (via "Update Ready" / `Reload` button or closing all tabs). | Deploy `v5.0.1` at Gate 1 before enabling backend CAPTCHA at Gate 5. Starting in `v5.0.1`, `sw.js` uses **network-first** for HTML navigations and `AuthLayout` exposes an `Update Ready` reload prompt on `/login` and `/signup`. |
| **Stale JavaScript bundles** | Old chunk hashes cached in browser/PWA fail against new `index.html` or lack Turnstile code. | `v5.0.1` increments `CACHE_NAME` (`algolens-shell-v5.0.1`), deletes only older `algolens-shell-*` caches on activate (preserving `localStorage` projects/preferences & IndexedDB runtimes), and reloads only after `controllerchange`. |
| **Interrupted Cloudflare Pages deployment** | Partial or aborted build does not replace live deployment atomically unless published; if build env vars changed without deploy, mismatch occurs. | Keep Supabase `Allow new users to sign up` **OFF** until Gate 9 smoke tests confirm the deployed `https://algolens-ezc.pages.dev` bundle matches expected env vars. |

---

## 2. Staged Production Rollout Runbook

### Gate 1 — Deploy `v5.0.1` Compatible Frontend (Signup & CAPTCHA Disabled)
1. Merge approved `feature/v5.0.1-public-registration-security` changes to `main` after code review and CI pass.
2. Confirm Cloudflare Pages build environment variables:
   - `VITE_BASE_PATH=/`
   - `VITE_AUTH_EMAIL_ENABLED=true`
   - `VITE_AUTH_SIGNUP_ENABLED=false` (MUST remain `false`)
   - `VITE_AUTH_CAPTCHA_ENABLED=false` (MUST remain `false` for Gate 1)
   - `VITE_AUTH_REDIRECT_URL=https://algolens-ezc.pages.dev`
   - `VITE_PRIVACY_CONTACT=algolens.5.0@gmail.com` (once owner confirms monitoring)
3. Deploy `dist` (`npm run build`).
4. **Verify:** Existing `v5.0.0` login, workspaces, Python/C/C++/JS runtimes, Java restriction, `AboutPage` (`v5.0.1`), and `SignupPage` closed notice operate normally. Allow an initial transition window for active PWA clients to receive `algolens-shell-v5.0.1`.

### Gate 2 — Configure Public Production Turnstile Site Key (Frontend)
1. In Cloudflare Turnstile (`AlgoLens-Production`, hostname `algolens-ezc.pages.dev`, mode `Managed`, pre-clearance `disabled`), copy **only** the public **Site Key**.
2. Set in Cloudflare Pages build environment variables:
   - `VITE_TURNSTILE_SITE_KEY=<AlgoLens-Production public site key>`
   - `VITE_AUTH_CAPTCHA_ENABLED=true`
   - Keep `VITE_AUTH_SIGNUP_ENABLED=false`.
3. Redeploy `dist` (`npm run build`).
4. **NEVER** store the Turnstile Secret Key in Cloudflare Pages `VITE_*` variables.

### Gate 3 — Verify Turnstile Widget Loading & Production CSP
1. Open `https://algolens-ezc.pages.dev/#/login` and `https://algolens-ezc.pages.dev/#/forgot-password` in Chrome and Edge (desktop + 390 px / 320 px mobile viewports).
2. Inspect DevTools **Network** and **Console**:
   - Confirm `https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit...` loads with HTTP `200` and zero CSP violations.
   - Inspect response headers for `/`, `/sandboxes/python-sandbox`, and `/sandboxes/java-sandbox`:
     - Root `Content-Security-Policy` permits `https://challenges.cloudflare.com` only in `script-src` and `frame-src`.
     - Sandbox CSPs remain `default-src 'none'`.
   - Confirm Turnstile widget renders cleanly in both **Developer Dark** and **Clean Light** themes with zero horizontal overflow (`CLS = 0`).
3. **Owner Gate:** Approve CSP and widget rendering before enabling server-side enforcement.

### Gate 4 — Manually Configure Turnstile Secret in Supabase
1. Copy the **Turnstile Secret Key** from Cloudflare Dashboard (`AlgoLens-Production`).
2. Open **Supabase Dashboard → Authentication → Attack Protection → Captcha Protection**.
3. Select **Cloudflare Turnstile** and paste the **Secret Key**.
4. **Do not** enable enforcement until Gate 2 & 3 are live and verified on `https://algolens-ezc.pages.dev`.

### Gate 5 — Coordinate Server-Side CAPTCHA Enforcement Without Locking Users Out
1. Confirm Gate 3 verified that the live `https://algolens-ezc.pages.dev` frontend is sending fresh `captchaToken` values.
2. Acknowledge the unavoidable transition window for any stale `v5.0.0` offline/cached browser tab: existing signed-in sessions remain valid, and any stale tab attempting login/OTP/recovery will need a reload (`Update Ready` / `Reload` prompt) to pick up `v5.0.1`.
3. Enable **Captcha Protection** in Supabase Auth.

### Gate 6 — Verify Existing Authentication Flows Under Live CAPTCHA
Using an **existing authorized test/owner account** (non-destructively):
1. Sign in via **Email + Password** with Turnstile completed → verify redirect to `/dashboard`.
2. Sign out, then sign in via **Email OTP** (`shouldCreateUser: false`) → verify 6-digit code arrives and signs in.
3. Test **unregistered email** on Email OTP login → verify no account is created and neutral error is returned.
4. Test **Forgot Password** → verify Turnstile resets after submission and recovery email arrives.
5. Verify **server-side enforcement** (attempting `/auth/v1/token?grant_type=password` without `captcha_token` against an isolated test account) → confirm Supabase rejects the request server-side.
6. Test **Account Security re-verification** (without deleting any real user account).

### Gate 7 — Complete Policy, Privacy, Eligibility & Backend Migration Reviews
1. Complete all sign-off items in:
   - [V5_0_1_POLICY_APPROVAL_CHECKLIST.md](V5_0_1_POLICY_APPROVAL_CHECKLIST.md) (Draft Terms of Use `/terms` including 18+ eligibility self-attestation, no managed recovery guarantees, and material-change notice/renewed acceptance; Privacy Notice `/privacy`; active monitoring/retention rules for `algolens.5.0@gmail.com`; moderation/suspension procedure; migration approval).
   - [V5_0_1_ELIGIBILITY_AND_PROVIDER_TERMS_DECISION_RECORD.md](V5_0_1_ELIGIBILITY_AND_PROVIDER_TERMS_DECISION_RECORD.md) (Owner + Trusted-Adult/Advisor review of the 18+ registration model, applicable youth/privacy laws, operator capacity, and provider terms).
   - [V5_0_1_DATA_RETENTION_VERIFICATION_CHECKLIST.md](V5_0_1_DATA_RETENTION_VERIFICATION_CHECKLIST.md) (including unresolved internal provider retention periods across Supabase, Cloudflare, and Google/Gmail).
2. **Review, Approve & Apply Database Migration (Before Deploying Updated Frontend):**
   - Review `supabase/migrations/20261216000001_algolens_policy_acceptances_and_registration_gate.sql`.
   - Apply the migration to the target Supabase project (keeping `"Allow new users to sign up"` **OFF**).
   - Verify `public.policy_versions` rows (`terms`, `privacy`, `eligibility_18_plus`), `public.user_policy_acceptances` RLS (`FORCE ROW LEVEL SECURITY`, `SELECT` own only), and RPC grants (`algolens_get_policy_acceptance_status`, `algolens_record_policy_acceptances`).
   - In **Supabase Dashboard → Authentication → Hooks**, verify whether **Before User Created** is available on the project plan and enable it pointing to Postgres Function `public.algolens_before_user_created` (if unavailable or incompatible on the Free plan, keep public registration **OFF** and treat as a launch blocker).
   - Verify existing accounts retain their profiles/progress untouched and are **not** assigned fabricated acceptance timestamps or forced to attest 18+ adult status (they will see `PolicyAcceptanceGate` for Terms & Privacy on next learning login, with export, deletion, and local progress preserved).
3. Verify Supabase **Authentication → URL Configuration**:
   - Site URL: `https://algolens-ezc.pages.dev`
   - Redirect URLs: `https://algolens-ezc.pages.dev/#/auth/callback`, `https://algolens-ezc.pages.dev/#/reset-password` (remove localhost origins from production project if no longer needed).
   - Edge Function `delete-account` `ALLOWED_ORIGINS`: `https://algolens-ezc.pages.dev`, and confirm deployed Edge Function code matches repository `supabase/functions/delete-account/`.
4. Verify CAPTCHA enforcement on **all** remaining applicable Supabase Auth endpoints (OTP, recovery, resend, and isolated signup; password login server-side `captcha_failed` already verified).

### Gate 8 — Deploy Updated Frontend (Signup Still Closed) & Conduct Controlled Acceptance Testing
1. Deploy the updated Cloudflare Pages frontend with `VITE_AUTH_EMAIL_ENABLED=true`, `VITE_AUTH_CAPTCHA_ENABLED=true`, `VITE_AUTH_SIGNUP_ENABLED=false` (still closed!), existing Turnstile site key, and `VITE_PRIVACY_CONTACT` unchanged.
2. Execute the consolidated procedure in [V5_0_1_FINAL_MANUAL_ACCEPTANCE_CHECKLIST.md](V5_0_1_FINAL_MANUAL_ACCEPTANCE_CHECKLIST.md) (with SMTP baseline/risk context in [V5_0_1_EMAIL_ACCEPTANCE_CHECKLIST.md](V5_0_1_EMAIL_ACCEPTANCE_CHECKLIST.md)).
3. Run new-account signup, `Before User Created` hook API rejection tests, `user_policy_acceptances` verification, email delivery, RLS isolation (`scripts/verify-supabase-rls.mjs`), JSON export, and disposable-account deletion **only** in an authorized isolated test environment—never temporarily open public production signup for testing.
4. Confirm `/#/terms`, `/#/privacy`, `/#/support`, and policy links work publicly without authentication on desktop and mobile (`320px`/`390px`) in Dark and Light themes, and confirm zero regressions in existing user sessions, saved projects, or RLS isolation.

### Gate 9 — Coordinate Frontend & Backend Public Registration Controls
**Critical Invariant:** Never leave Supabase backend signup enabled while the frontend registration UI is disabled, and never enable public signup without Supabase CAPTCHA and rate limits active.
1. In **Supabase Dashboard → Authentication → Providers → Email**, verify:
   - **Allow new users to sign up**: ON (only at launch time)
   - **Confirm email**: ON
   - **Email OTP length**: `6`, expiry `600s`, **Minimum password length**: `8`
   - **Phone & Anonymous sign-ins**: OFF
   - **Captcha Protection**: ON
2. In **Cloudflare Pages**, set `VITE_AUTH_SIGNUP_ENABLED=true` (with `VITE_AUTH_CAPTCHA_ENABLED=true`, `VITE_TURNSTILE_SITE_KEY` set, and `VITE_PRIVACY_CONTACT` set) and deploy.
3. Smoke-test `/#/signup` immediately after deploy.

### Gate 10 — Post-Launch Monitoring
Monitor Supabase Auth logs (accessible for the **last 24 hours** on the Free tier—triage promptly before the 24h window rolls over; look for `captcha_failed`, `429`), Gmail SMTP sender mailbox (`algolens.5.0@gmail.com` bounces/blocks/quotas), Cloudflare Turnstile security signals (`AlgoLens-Production`; note Web Analytics remains disabled), and Supabase Free DB/Storage quotas.

---

## 3. Immediate Rollback, Minimal Recovery & Incident-Response Procedure

For the full minimal recovery and incident-response recommendation (including **no automated export of production personal data**, absence of Supabase Free scheduled backups/PITR, and 24-hour log triage), see [V5_0_1_DATA_RECOVERY_AND_INCIDENT_RESPONSE.md](V5_0_1_DATA_RECOVERY_AND_INCIDENT_RESPONSE.md).

### Scenario A — Close Public Registration Immediately (Preserve Existing Users & Policy Records)
1. **Authoritative Backend Closure (Immediate, <30 seconds):**
   - Open **Supabase Dashboard → Authentication → Providers → Email**.
   - Toggle **"Allow new users to sign up"** **OFF** and Save.
   - Blocks all `/auth/v1/signup` and `signInWithOtp` (`shouldCreateUser: true`) requests immediately while preserving existing user login, OTP login (`shouldCreateUser: false`), password reset, active sessions, and `public.user_policy_acceptances` audit records.
2. **Frontend Closure:**
   - Set `VITE_AUTH_SIGNUP_ENABLED=false` in Cloudflare Pages and redeploy (or roll back to Gate 6 deployment).
3. **Never** run destructive database rollbacks or delete `public.user_policy_acceptances` records during an incident rollback.

### Scenario B — Turnstile Widget Outage Locking Out Existing Users
**MANDATORY SAFETY ORDER:** Never disable Supabase CAPTCHA enforcement while public registration remains enabled!
1. **First**, verify/toggle Supabase **"Allow new users to sign up"** **OFF** (and `VITE_AUTH_SIGNUP_ENABLED=false` if enabled) so unguarded public signups cannot occur.
2. **Second**, temporarily disable **Captcha Protection** in **Supabase Dashboard → Authentication → Attack Protection** so existing accounts can still authenticate.
3. Optionally set `VITE_AUTH_CAPTCHA_ENABLED=false` in Cloudflare Pages and redeploy (or roll back to Gate 1 `v5.0.1` deployment) until Turnstile recovers.

### Scenario C — Full Application Rollback to `v5.0.0`
1. **First**, ensure Supabase **"Allow new users to sign up"** is **OFF** and **Captcha Protection** is **OFF** (since `v5.0.0` has no Turnstile widget—turning off signup first guarantees zero unguarded signup window!).
2. In **Cloudflare Pages → Deployments**, roll back to the verified `v5.0.0` deployment (commit `09d070e` / `aff8a30`).
3. Never reset the production database or run destructive scripts against production accounts.
