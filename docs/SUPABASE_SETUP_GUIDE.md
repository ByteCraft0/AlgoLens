# AlgoLens — Supabase Setup & Owner Configuration Guide (P01.1)

This guide lists every external step required by the repository owner to connect AlgoLens to a live Supabase project. Do **not** commit `.env.local` or secret keys to Git.

---

## 1. Create or Select a Supabase Project

1. Open the Supabase Dashboard and create a new project (or select an existing one).
2. Note your **Project URL** (`https://<project-ref>.supabase.co`).
3. Note your **Publishable Key** (or legacy `anon` public key) from **Project Settings → API**.

---

## 2. Configure Frontend Environment Variables

Copy `.env.example` to `.env.local` for local development (or set them as build-time environment variables in GitHub Actions / deployment):

| Variable | Visibility | Value |
|---|---|---|
| `VITE_SUPABASE_URL` | Public | `https://<project-ref>.supabase.co` |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Public | Your Supabase publishable (or anon) key |
| `VITE_AUTH_EMAIL_ENABLED` | Public | `true` (default; email-exclusive auth) |
| `VITE_AUTH_SIGNUP_ENABLED` | Public | `false` (default; gates frontend signup UI only) |
| `VITE_AUTH_REDIRECT_URL` | Public | Optional override (e.g. `https://bytecraft0.github.io/AlgoLens`) |
| `VITE_PRIVACY_CONTACT` | Public | Owner-controlled privacy contact email |

> **Never** place `SUPABASE_SERVICE_ROLE_KEY`, secret keys, database passwords, or SMTP passwords in `VITE_*` variables. Phone/SMS authentication is intentionally disabled (`VITE_AUTH_PHONE_ENABLED` is no longer used at runtime).

---

## 3. Apply Database & Storage SQL Migrations

Run the versioned migrations in order using the Supabase CLI (`supabase db push`) or the Supabase SQL Editor:

1. `supabase/migrations/20261209000001_algolens_auth_schema.sql` — creates `profiles`, `user_preferences`, `user_algorithm_progress`, `user_saved_algorithms`, `user_learning_activity`, idempotent signup trigger `algolens_handle_new_user()`, and strict `auth.uid()` RLS policies.
2. `supabase/migrations/20261209000002_algolens_avatar_storage.sql` — creates the private `avatars` bucket (2 MB limit, PNG/JPEG/WebP only) and per-user folder RLS policies.
3. `supabase/migrations/20261209000003_algolens_deletion_challenges.sql` — creates `public.account_deletion_challenges` (locked down with `FORCE ROW LEVEL SECURITY`, zero `anon`/`authenticated`/`public` privileges, and explicit `service_role` CRUD grants), `public.algolens_verify_active_session` RPC over `auth.sessions`, and `public.algolens_avatar_write_allowed` storage gate to block concurrent avatar uploads during deletion.

---

## 4. Deploy the Privileged Account Deletion Edge Function

Account deletion requires server-side admin privileges (`SUPABASE_SERVICE_ROLE_KEY`) that must never be shipped in the browser:

```bash
supabase login
supabase link --project-ref <your-project-ref>
supabase functions deploy delete-account
# Production CORS (strictly production origin only, no wildcards or localhost origins):
supabase secrets set ALLOWED_ORIGINS="https://bytecraft0.github.io"
# Local / isolated dev-test project CORS (include port 5174 if Vite falls back from 5173):
# supabase secrets set ALLOWED_ORIGINS="http://localhost:5173,http://localhost:5174,http://localhost:4173"
```

Verify in the Supabase Dashboard under **Edge Functions → delete-account** that `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` are available in the function runtime environment (Supabase provides these automatically to deployed Edge Functions). Note that CORS origin checks (`ALLOWED_ORIGINS`) provide browser convenience only and never substitute for JWT, session-bound `amr` recent authentication, `auth.sessions` active-session verification, and atomic single-use challenge verification.

---

## 5. Configure Authentication Providers & Redirect URLs

In **Authentication → URL Configuration**:
- **Site URL:**
  - Development: `http://localhost:5173` (or `http://localhost:5174` when port `5173` is already in use, because `vite.config.js` sets `strictPort: false`)
  - Production (GitHub Pages): `https://bytecraft0.github.io/AlgoLens`
- **Additional Redirect URLs** (avoid broad wildcards; include `5174` only in development/test projects):
  - Development / Test:
    - `http://localhost:5173/#/auth/callback`
    - `http://localhost:5173/#/reset-password`
    - `http://localhost:5174/#/auth/callback`
    - `http://localhost:5174/#/reset-password`
    - `http://localhost:4173/#/auth/callback`
    - `http://localhost:4173/#/reset-password`
  - Production:
    - `https://bytecraft0.github.io/AlgoLens/#/auth/callback`
    - `https://bytecraft0.github.io/AlgoLens/#/reset-password`

In **Authentication → Providers → Email**:
- Enable **Email** provider.
- Keep **"Allow new users to sign up"** **OFF** while public registration is restricted. (Frontend `VITE_AUTH_SIGNUP_ENABLED=false` only disables the UI; Supabase's server-side toggle is required to reject direct `/auth/v1/signup` API requests.)
- Enable **Confirm email** for verified signups.
- Set **Email OTP length** to **6** digits (matching AlgoLens's 6-digit `OTPInput` component and `normalizeOtpToken()` validation).
- Configure custom **SMTP** (e.g., Resend, Postmark, Amazon SES, or Brevo) with a verified sender domain for production reliability and rate-limit headroom (built-in default Supabase email sending is strictly rate-limited for development).

In **Authentication → Providers → Phone & Anonymous**:
- Keep **Phone** provider **disabled** (AlgoLens uses email-exclusive authentication with zero paid SMS providers).
- Keep **Enable anonymous sign-ins** **disabled**.

In **Authentication → Email Templates**:
- Apply the branded examples from `supabase/templates/`:
  - `confirm-signup.html` (includes `{{ .Token }}` 6-digit OTP + `{{ .ConfirmationURL }}`)
  - `magic-link-otp.html` (includes `{{ .Token }}` 6-digit OTP for passwordless sign-in)
  - `reset-password.html` (includes `{{ .ConfirmationURL }}` + `{{ .Token }}`)
  - `email-change.html` (includes `{{ .Token }}` + `{{ .ConfirmationURL }}`)

---

## 6. Phone / SMS Authentication Policy

AlgoLens exclusively uses email-based authentication to avoid recurring third-party SMS provider costs (Twilio, MessageBird, Vonage, etc.). Phone/SMS login, registration, and settings UI are removed from the application, and Supabase **Phone** provider must remain **disabled**.

---

## 7. Security & Abuse-Prevention Settings

In **Authentication → Rate Limits** and **Attack Protection**:
- Review OTP request cooldowns, verification attempt limits, and token expiry lifetimes.
- Enable **Leaked / Breached Password Protection** (HaveIBeenPwned integration, where supported on your Supabase plan).
- Optionally configure **CAPTCHA** (Turnstile or hCaptcha) for signup/OTP endpoints if public abuse occurs; keep guest curriculum access completely CAPTCHA-free.

---

## 8. Isolated Test Project Setup, Live Verification & Age/Privacy Compliance (Pending Owner Setup)

### Isolated Development / Test Project Instructions
`scripts/verify-supabase-rls.mjs` creates and deletes disposable users, writes rows across all five application tables, uploads/downloads/removes PNG fixtures in `avatars`, backdates deletion challenges, and permanently deletes a test account. **Never run it against a production database.**

1. Create a **separate isolated Supabase development/test project** (distinct from any production project).
2. Apply all three SQL migrations (`000001`, `000002`, `000003`) and deploy `delete-account` to that test project.
3. Supply the **test project** credentials in your local shell environment only (never in `.env.local` `VITE_*` variables and never printed to logs; `SUPABASE_TEST_PROJECT_REF` is mandatory and must match `<test-project-ref>.supabase.co` exactly):
   - `SUPABASE_URL=https://<test-project-ref>.supabase.co`
   - `SUPABASE_ANON_KEY=<test-project-publishable-or-anon-key>`
   - `SUPABASE_SERVICE_ROLE_KEY=<test-project-service-role-key>`
   - `SUPABASE_TEST_PROJECT_REF=<test-project-ref>`
   - `ALGOLENS_ALLOW_DESTRUCTIVE_RLS_TEST=true`
4. Run the verifier with explicit confirmation:

```bash
node scripts/verify-supabase-rls.mjs --require-live --confirm-isolated-test-project
```

### Age, Consent & Privacy Review Requirements
Public registration remains disabled for production deployment until all security, isolated-project, and legal privacy acceptance gates pass:
- Review applicable age-related and student privacy laws and policies for your target audience (e.g., COPPA, FERPA, GDPR-K, or institutional policies), including parental consent or age-gating rules where applicable.
- Keep SMS authentication disabled (`VITE_AUTH_PHONE_ENABLED=false`) until an external messaging provider is configured and approved.
- Replace `VITE_PRIVACY_CONTACT` (`privacy@example.invalid`) with an owner-controlled privacy contact email.
- Keep guest curriculum access 100% open without requiring accounts or CAPTCHA.

### Live Verification Checklist (Pending Owner Execution)
- [ ] Run `node scripts/verify-supabase-rls.mjs --require-live --confirm-isolated-test-project` against the isolated test project and verify all 5 tables, storage isolation, challenge expiry, and User A deletion + User B preservation pass.
- [ ] Email signup → receive real 6-digit OTP / confirmation link (`/#/auth/callback`) → verify → personalized greeting appears.
- [ ] Email password login, Email OTP login, resend cooldown, Forgot Password → Reset Password (`/#/reset-password`).
- [ ] Re-verify identity on `/account/security` via both password and passwordless email OTP before account deletion.
- [ ] Upload/remove avatar in private `avatars` bucket; confirm another user cannot read, overwrite, or delete it.
- [ ] Sync progress across two browsers, export JSON data, and test `delete-account` on a disposable test account.
