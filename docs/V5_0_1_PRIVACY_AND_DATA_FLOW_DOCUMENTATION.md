# AlgoLens v5.0.1 — Updated Privacy & Data-Flow Documentation

**Status:** Technical data-flow documentation aligned with AlgoLens v5.0.1 repository code (`src/pages/PrivacyPage.jsx`, `src/pages/TermsPage.jsx`, `src/pages/AccountSettingsPage.jsx`, `src/pages/AccountSecurityPage.jsx`, `src/services/cloudSyncService.js`, `src/services/storageService.js`, `src/execution/runtimes/runtimeCache.js`, and `supabase/functions/delete-account/`) and verified dashboard findings from **December 16, 2026**. This is **not** legal advice or a regulatory compliance certification.

---

## 1. End-to-End Data Inventory & Control Boundaries

| Component / Store | Data Processed | Storage Location | Controlled By | Notes, Verified Settings (Dec 16, 2026) & Limitations |
|---|---|---|---|---|
| **Supabase Auth** | Email address, salted password hash (if password auth chosen), OTP state, `auth.sessions` metadata, IP/rate-limit signals | Supabase Free project (`auth` schema) | Supabase (processor/platform) & Project Owner (project config) | Email authentication and email confirmation **enabled**; public registration, Phone/SMS, and Anonymous auth **disabled**. Server-side CAPTCHA enforcement verified for password login; OTP/recovery/resend/isolated signup CAPTCHA checks remain open. Passwords and OTPs are never copied to `public.*` tables. |
| **Supabase PostgreSQL (`public.*`)** | User UUID, optional `display_name` (max 80 chars), `avatar_path`, preferences (`theme`, `motion_preference`, workspace settings), algorithm progress, saved bookmarks, activity events, and versioned policy acceptances (`user_policy_acceptances`: `policy_type`, `policy_version`, server-generated `accepted_at`, `source` for `terms`, `privacy`, `eligibility_18_plus`) | Supabase Free PostgreSQL | Project Owner (app schema + RLS) & Supabase (infra) | Protected by `FORCE ROW LEVEL SECURITY` scoped to `(select auth.uid())`. `user_policy_acceptances` allows client `SELECT` only (writes strictly via server trigger or authenticated RPC validating against `policy_versions`). Sync `INSERT`/`UPDATE` requires current policy acceptances; `SELECT` (export) and `DELETE` remain preserved. **Free-tier limitations:** User-accessible scheduled database backups are **not included**, **Point-in-Time Recovery (PITR) is unavailable**, and managed recovery guarantees are **absent**. Supabase Assistant third-party AI data-sharing opt-in is **disabled**. Dashboard log access is **24 hours** (longer presets locked); provider-internal retention periods remain unresolved. |
| **Supabase Storage (`avatars`)** | Optional profile avatar image (max 2 MB, PNG/JPEG/WebP only; SVG/HTML blocked) | Private `avatars` bucket (`<userId>/avatar-*.ext`) | Project Owner (bucket policies + client EXIF strip) & Supabase | EXIF/camera/location metadata stripped client-side via canvas re-encoding when supported. Served via 1-hour signed URLs. No user-accessible scheduled backup or PITR guarantees on Free plan. |
| **Deletion Challenges (`account_deletion_challenges`)** | SHA-256 hash of 256-bit single-use token, `user_id`, `session_id`, expiry/lock timestamps | Supabase Free PostgreSQL | Server-only (`service_role` + `delete-account` Edge Function) | `anon`/`authenticated`/`public` have zero access. Cascades on `auth.users` deletion. |
| **Gmail Custom SMTP (Port 465) & Privacy Mailbox** | Recipient email address, verification/OTP/recovery message content, SMTP delivery/bounce headers, support/privacy correspondence at `algolens.5.0@gmail.com` | Google / Gmail mail systems | Google/Gmail (provider) & Account Owner | Privacy mailbox access and monitoring are **user-confirmed** (Dec 16, 2026). Dashboard shows no configured forwarding address, **POP disabled**, and **IMAP deletion configured to archive messages**. **Important caveats:** These settings do **not** establish Google/Gmail internal retention periods for Sent, Archived (`All Mail`), Trash, or bounce/SMTP records, and do **not** rule out all forwarding rules (e.g., filter-based forwarding, delegates, or OAuth apps). |
| **Cloudflare Pages** | HTTP request metadata (IP address, User-Agent, requested path/headers, TLS metadata) | Cloudflare edge network | Cloudflare | Serves static frontend assets and applies `public/_headers` CSP/security headers. Cloudflare Web Analytics is **disabled**, and Pages Functions metrics show **no data** for the inspected range. **Important caveat:** Disabling Web Analytics does **not** prevent Cloudflare edge infrastructure or security metadata processing. Internal retention periods remain unresolved. |
| **Cloudflare Turnstile (`AlgoLens-Production`)** | Browser/TLS/IP signals, challenge state, ephemeral verification token | Cloudflare edge | Cloudflare | Remains **enabled**; loaded lazily **only** on auth and re-auth screens when CAPTCHA is active; never loaded in learning workspaces or code sandboxes. Security/bot metadata processing continues independently of Web Analytics being disabled. |
| **Runtime Asset CDN (`cdn.jsdelivr.net` or `VITE_RUNTIME_ASSETS_BASE_URL`)** | Standard HTTP request metadata (IP, User-Agent, requested package URL) when installing Python or C/C++ compilers | jsDelivr CDN (or custom host) | jsDelivr (or self-hosted operator) | Downloads SHA-256 verified Pyodide (`13.8 MB`) and YoWASP Clang/LLVM WASI (`104.4 MB`) packages on demand. |
| **Browser `sessionStorage` / `localStorage`** | Auth tokens (`sessionStorage` by default; `localStorage` if "Stay signed in"), `algolens_just_signed_in`, sync consent flag, progress/bookmarks/activity cache, **local-only** Developer Studio projects/drafts, coding analytics, benchmark/experiment histories, recent workspaces | User's browser | User (local device) & App client code | Browser tokens are client-managed, not HttpOnly cookies. Deleting hosted account data clears the active browser only, not other devices. |
| **Browser `IndexedDB` (`algolens-runtime-cache`)** | Cached SHA-256 verified WASM runtime binaries | User's browser | User (local device) | Isolated from user projects and auth data. |
| **Service Worker (`algolens-shell-v5.0.1`)** | Same-origin static shell files (`index.html`, assets, manifest, sandboxes) | User's browser Cache Storage | App client code | Strictly excludes `/auth/`, `/rest/`, `/functions/`, `Authorization`-header requests, and query-string URLs. |

---

## 2. Verified Infrastructure Boundaries & Retention Caveats (December 16, 2026)

1. **Absence of Scheduled Backups, PITR & Managed Recovery Guarantees:**
   - Verified in Supabase Dashboard: the Free plan does **not** provide user-accessible scheduled database backups, and **Point-in-Time Recovery (PITR) is unavailable**.
   - Consequently, AlgoLens has **no managed database rollback or recovery guarantee** for deleted or overwritten hosted account data. Users are advised to retain personal backups of learning records via the sanitized JSON export tool in **Account Settings** (`/account/settings`), and permanent account deletion is irreversible once executed.
2. **Dashboard Log Accessibility vs. Provider-Internal Retention:**
   - Supabase Dashboard log access is restricted to the **last 24 hours**, with longer preset ranges locked on the Free plan.
   - Owner-visible dashboard log access (24 hours) must **not** be confused with how long Supabase, Cloudflare, or Google/Gmail retain logs or infrastructure telemetry internally. Exact **internal provider retention periods remain unresolved**.
3. **Disabled Web Analytics Does Not Eliminate Infrastructure/Security Metadata:**
   - Cloudflare Web Analytics is **disabled**, Cloudflare Pages Functions metrics show no data for the inspected range, and Supabase Assistant third-party AI data-sharing opt-in is **disabled**.
   - Disabling Web Analytics removes client-side web-analytics beacons only; Cloudflare Pages edge routing, security headers, Cloudflare Turnstile bot verification, Supabase Auth/API requests, Gmail SMTP delivery, and on-demand CDN fetches still process ordinary network and security metadata.
4. **Gmail Configuration Caveats:**
   - Observing no configured forwarding address, POP disabled, and IMAP deletion set to archive does **not** prove how long messages, Sent copies, Archived messages, or bounce logs are retained in Google/Gmail systems, nor does it prove the absence of filter-based forwarding rules, delegates, or connected OAuth access.

---

## 3. Direct Official Provider Privacy Links (Verified)

Included directly on `/#/privacy`:

- **Supabase Privacy Policy:** https://supabase.com/privacy
- **Cloudflare Privacy Policy:** https://www.cloudflare.com/privacypolicy/
- **Cloudflare Turnstile Privacy Addendum:** https://www.cloudflare.com/trust-hub/turnstile-privacy-addendum/
- **Google Privacy Policy (Gmail SMTP):** https://policies.google.com/privacy
- **jsDelivr Privacy Policy (default runtime CDN):** https://www.jsdelivr.com/terms/privacy-policy

---

## 4. Data Export & Permanent Account Deletion Accuracy

### 4.1 JSON Data Export (`AccountSettingsPage.jsx` -> `buildAccountExportPayload`)
- Exports: `schemaVersion`, `exportedAt`, `product`, `account` (`id`, `maskedEmail`, `maskedPhone`, `createdAt`), `profile` (`displayName`, `hasAvatar`, `updatedAt`), `learningProgress`, `savedAlgorithmIds`, `recentActivity`, `dailyActivity`, `recentWorkspaces`, and `preferences`.
- **Never exports:** raw email/phone, passwords, password hashes, OTPs, session tokens, or local Developer Studio source files/IndexedDB caches.

### 4.2 Permanent Account Deletion (`AccountSecurityPage.jsx` -> `delete-account` Edge Function)
Verified against `supabase/functions/delete-account/handler.ts` and `security.ts`:
1. Requires active, non-revoked session verified against `auth.sessions` via `algolens_verify_active_session`.
2. Requires session-bound recent authentication (`amr` + `session_id`) within **15 minutes** (via password or email OTP re-verification).
3. Requires explicit typed confirmation phrase `DELETE_MY_ACCOUNT`.
4. Issues and atomically claims a 5-minute, single-use, session-bound SHA-256 challenge token (`account_deletion_challenges`) with 60-second lease locking and concurrent avatar-upload blocking (`algolens_avatar_write_allowed`).
5. Performs paginated, subfolder-aware cleanup of all `avatars/<userId>/...` storage objects before and after calling `auth.admin.deleteUser(user.id)` (which cascades in PostgreSQL to `profiles`, `user_preferences`, `user_algorithm_progress`, `user_saved_algorithms`, `user_learning_activity`, `user_policy_acceptances`, and `account_deletion_challenges`).
6. Clears profile caches, account-scoped `localStorage` keys for that user in the active browser, and local auth session storage.

### 4.3 Known Differences Between Repository Code & Deployed Backend
- `supabase/functions/delete-account/security.ts` now includes `https://algolens-ezc.pages.dev` in `DEFAULT_ALLOWED_ORIGINS` (alongside `https://bytecraft0.github.io`, `http://localhost:5173`, `http://localhost:4173`), while production deployment should still maintain `ALLOWED_ORIGINS` explicitly in Supabase Edge Function secrets.
- Live equivalence between the repository `delete-account` Edge Function (and pending local migration `20261216000001_algolens_policy_acceptances_and_registration_gate.sql`) and the deployed production Supabase backend—plus live disposable-account deletion on an isolated target—remain **unresolved** until deployed/verified.
- External Storage removal and Auth deletion cannot be wrapped in one atomic SQL transaction (mitigated by pre/post sweeps, upload gating, and bounded challenge recovery).

---

## 5. Privacy Contact & Operational Requirements

- `VITE_PRIVACY_CONTACT` mechanism is preserved (`getPrivacyContact()` validates email format and rejects empty or `.invalid`/`example.*` placeholders).
- Configured contact: `algolens.5.0@gmail.com`.
- Supports: privacy questions, data access/correction requests, data export assistance, account deletion support, and security concerns.
- **Status:** Privacy mailbox access and monitoring are user-confirmed (December 16, 2026). Formal response-time commitments, mailbox retention/purge rules, and final policy approvals remain pending before public registration can be enabled.
