# AlgoLens — Account Security & Privacy Architecture (P01.1)

---

## 1. Password Security Model

- **Provider-managed hashing:** User passwords are submitted over HTTPS directly to Supabase Auth (`auth.signUp`, `auth.signInWithPassword`, `auth.updateUser`) and stored exclusively inside `auth.users` using Supabase Auth's salted, one-way password hashing.
- **No readable passwords:** AlgoLens never creates a public `users` table with password hashes, never encrypts passwords reversibly, and provides zero administrative capability to retrieve a user's original password. Password recovery uses verified reset flows only.
- **Zero client persistence:** Plaintext passwords are never written to `localStorage`, `sessionStorage`, `user_metadata`, `profiles`, URL parameters, analytics, or error logs, and password form state is cleared on submission and unmount.
- **Local strength meter:** Password strength guidance in `src/auth/authValidation.js` executes 100% locally in memory and never transmits passwords to external APIs.
- **Honest security statement:** Protected hashes are not directly decryptable, though no web application can guarantee absolute invulnerability against compromised client environments, malicious browser extensions, or compromised infrastructure.

---

## 2. Database & Storage Authorization (RLS)

All private user tables enforce `ENABLE ROW LEVEL SECURITY` and `FORCE ROW LEVEL SECURITY`, with `anon` and `public` privileges explicitly revoked and scoped `SELECT, INSERT, UPDATE, DELETE` privileges granted only to `authenticated` (subject to RLS):

- `public.profiles` (`(select auth.uid()) = id`)
- `public.user_preferences` (`(select auth.uid()) = user_id`)
- `public.user_algorithm_progress` (`(select auth.uid()) = user_id`)
- `public.user_saved_algorithms` (`(select auth.uid()) = user_id`)
- `public.user_learning_activity` (`(select auth.uid()) = user_id`)

Every `UPDATE` policy enforces both `USING` and `WITH CHECK` ownership checks so rows cannot be reassigned to another `user_id`. Note: static SQL assertions in Vitest verify schema structure only; live multi-user and anonymous enforcement must be verified against a migrated Supabase project using `node scripts/verify-supabase-rls.mjs --require-live` (currently **pending** external provisioning).

### Private Avatar Storage
- Bucket `avatars` is private (`public = false`) with a 2 MB size cap and MIME allowlist (`image/png`, `image/jpeg`, `image/webp`).
- `image/svg+xml` and `text/html` are explicitly blocked to prevent stored XSS.
- Client upload (`src/services/profileService.js`) re-encodes images via offscreen canvas where supported to strip EXIF camera/location metadata.
- Access uses short-lived signed URLs scoped to `(storage.foldername(name))[1] = (select auth.uid())::text`.

---

## 3. Session & Token Trade-offs

- **Stay signed in unchecked (default):** Tokens reside in `sessionStorage` and are cleared when the browser session ends (note: some browsers restore `sessionStorage` when restoring crashed tabs).
- **Stay signed in checked:** Tokens reside in `localStorage` across browser restarts until expiration or sign-out.
- **Static SPA constraint:** Because AlgoLens deploys as a static SPA (GitHub Pages) without a mandatory custom Node/BFF server, tokens are managed by the Supabase JS client in browser storage rather than `HttpOnly` server cookies. Protect against XSS by avoiding `dangerouslySetInnerHTML`, sanitizing names as plain text, and preserving strict CSP boundaries.
- **Revocation window:** `signOut({ scope: 'global' | 'others' })` revokes refresh tokens, while already-issued short-lived JWT access tokens remain valid until their configured expiration interval.

---

## 4. Privileged Account Deletion & Data Export

- **JSON Export:** `buildAccountExportPayload()` exports profile metadata, progress, saved algorithms, activity, and preferences without emails/phones unmasked or any credentials/tokens.
- **Server-side deletion (`supabase/functions/delete-account/index.ts` + `handler.ts`, pinned `@supabase/supabase-js@2.120.0`):**
  - Verifies caller identity strictly from the Bearer JWT via `userClient.auth.getUser(jwt)` (never trusts body-supplied user IDs, timestamps, or flags), and verifies active non-revoked session existence directly in `auth.sessions` via the `service_role`-only `algolens_verify_active_session` RPC.
  - **Fail-closed session-bound recent authentication:** Inspects verified JWT `sub`, `exp`, `is_anonymous`, `session_id`, and `amr` (only verified interactive methods such as `password`, `otp`, `magiclink`, `recovery`, `oauth`, `sso/saml`, `totp`, `webauthn` within 15 minutes; rejects missing, malformed, string-only, anonymous, unsupported, future-skewed, or expired claims rather than falling back to account-level `last_sign_in_at`).
  - **Passwordless & password reauthentication (`AccountSecurityPage.jsx`):** Both passwordless OTP accounts and password accounts can re-verify identity in-page (`requestSessionReauthOtp` / `reauthenticateSessionWithPassword`) to obtain a fresh session JWT `amr` claim before deletion.
  - **Short-lived, single-use, session-bound deletion challenge:** `action: 'issue_challenge'` bounds issuance per user window (`MAX_CHALLENGES_PER_USER_WINDOW`), prunes expired rows, checks invalidation errors explicitly, and stores a SHA-256 hash of a 256-bit random token in `public.account_deletion_challenges` (5-minute TTL, locked by `FORCE ROW LEVEL SECURITY` with zero `anon`/`authenticated`/`public` privileges and explicit `service_role` grants). `action: 'confirm_delete'` atomically claims and locks (`consumed_at`, `deletion_started_at`) the challenge **before** any destructive storage or auth operations begin.
  - **Complete paginated avatar cleanup, orphan prevention & bounded recovery:** `algolens_avatar_write_allowed()` blocks concurrent avatar uploads once deletion starts or after `auth.users` deletion; `removeAllUserAvatars()` paginates (`limit: 100`) and traverses nested folders under `avatars/<user.id>/...` both before and after `deleteUser()`, with bounded recovery (`MAX_CHALLENGE_RECOVERY_ATTEMPTS`) on partial storage or auth deletion failures.
  - **Explicit CORS origin allowlist:** Configured via `ALLOWED_ORIGINS` (production configured strictly to production origin without wildcards or unnecessary localhost origins; dev/test projects may explicitly include `http://localhost:5173`, `http://localhost:5174`, `http://localhost:4173`). CORS is browser convenience only and never substitutes for authentication.
  - **Cascading SQL cleanup:** Deleting `auth.users` cascades via `ON DELETE CASCADE` across `profiles`, `user_preferences`, `user_algorithm_progress`, `user_saved_algorithms`, `user_learning_activity`, and `account_deletion_challenges`. Historical database backups expire according to Supabase's retention schedule.

---

## 5. Control Verification Status Matrix

| Control Area | Implemented | Locally Tested (Unit / Mock / Static) | Live Verification Status |
|---|---|---|---|
| Password hashing & zero client password persistence | Yes (Supabase Auth + `AccountSecurityPage`/`LoginPage`/`SignupPage`) | Yes (`p011Authentication.test.jsx`) | **Pending** live signup/login test |
| Session-bound `amr` recent auth + single-use challenge | Yes (`delete-account/index.ts` + `security.ts` + `000003` SQL) | Yes (`p011SyncAndSecurity.test.jsx`) | **Pending** live Edge Function run |
| Paginated avatar cleanup & safe failure retry | Yes (`removeAllUserAvatars` in `security.ts`) | Yes (`p011SyncAndSecurity.test.jsx`) | **Pending** live Storage run |
| RLS on 5 user tables + challenges + `avatars` bucket | Yes (`000001`, `000002`, `000003` migrations) | Static SQL assertions only (`p011SyncAndSecurity.test.jsx`) | **Pending** (`verify-supabase-rls.mjs --require-live`) |
| HashRouter PKCE / token_hash / recovery callbacks | Yes (`authConfig.js`, `authService.js`, `AuthProvider.jsx`) | Yes (mocked URL + client tests) | **Pending** live email confirmation & recovery test |

---

## 6. Data Minimization & Privacy Notice

- **Collected (only when user creates an account):** One verified contact (email or mobile number), optional preferred display name, optional avatar image, learning progress, bookmarks, genuine workspace activity timestamps, and workspace preferences.
- **Not collected:** Precise GPS location, legal names, government IDs, contact lists, biometric data, advertising identifiers, third-party behavioral analytics, or hidden telemetry.
- **Younger learners:** Guests can use the entire curriculum without providing any personal data. Before public launch with minors/students, the owner must complete applicable age-consent and legal privacy review and replace `VITE_PRIVACY_CONTACT` (`privacy@example.invalid`) with a real contact address.
