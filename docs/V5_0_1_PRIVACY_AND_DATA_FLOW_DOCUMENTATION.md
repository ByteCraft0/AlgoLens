# AlgoLens v5.0.1 — Updated Privacy & Data-Flow Documentation

**Status:** Technical data-flow documentation aligned with AlgoLens v5.0.1 repository code (`src/pages/PrivacyPage.jsx`, `src/pages/TermsPage.jsx`, `src/pages/AccountSettingsPage.jsx`, `src/pages/AccountSecurityPage.jsx`, `src/services/cloudSyncService.js`, `src/services/storageService.js`, `src/execution/runtimes/runtimeCache.js`, and `supabase/functions/delete-account/`). This is **not** legal advice or a regulatory compliance certification.

---

## 1. End-to-End Data Inventory & Control Boundaries

| Component / Store | Data Processed | Storage Location | Controlled By | Notes & Limitations |
|---|---|---|---|---|
| **Supabase Auth** | Email address, salted password hash (if password auth chosen), OTP state, `auth.sessions` metadata, IP/rate-limit signals | Supabase Free project (`auth` schema) | Supabase (processor/platform) & Project Owner (project config) | Email-only auth (Phone/SMS and Anonymous auth disabled). Passwords and OTPs are never copied to `public.*` tables. |
| **Supabase PostgreSQL (`public.*`)** | User UUID, optional `display_name` (max 80 chars), `avatar_path`, preferences (`theme`, `motion_preference`, workspace settings), algorithm progress, saved bookmarks, activity events | Supabase Free PostgreSQL | Project Owner (app schema + RLS) & Supabase (backups/infra) | Protected by `FORCE ROW LEVEL SECURITY` scoped to `(select auth.uid())`. Encrypted DB backups expire per Supabase Free schedule. |
| **Supabase Storage (`avatars`)** | Optional profile avatar image (max 2 MB, PNG/JPEG/WebP only; SVG/HTML blocked) | Private `avatars` bucket (`<userId>/avatar-*.ext`) | Project Owner (bucket policies + client EXIF strip) & Supabase | EXIF/camera/location metadata stripped client-side via canvas re-encoding when supported. Served via 1-hour signed URLs. |
| **Deletion Challenges (`account_deletion_challenges`)** | SHA-256 hash of 256-bit single-use token, `user_id`, `session_id`, expiry/lock timestamps | Supabase Free PostgreSQL | Server-only (`service_role` + `delete-account` Edge Function) | `anon`/`authenticated`/`public` have zero access. Cascades on `auth.users` deletion. |
| **Gmail Custom SMTP (Port 465)** | Recipient email address, verification/OTP/recovery message content, SMTP delivery/bounce headers | Google / Gmail mail systems | Google/Gmail (provider) & Sender account owner | Retained in sender Sent/bounce logs and recipient mail systems under Google policies. |
| **Cloudflare Pages** | HTTP request metadata (IP address, User-Agent, requested path/headers, TLS metadata) | Cloudflare edge network | Cloudflare | Serves static frontend assets and applies `public/_headers` CSP/security headers. |
| **Cloudflare Turnstile (`AlgoLens-Production`)** | Browser/TLS/IP signals, challenge state, ephemeral verification token | Cloudflare edge | Cloudflare | Loaded lazily **only** on auth and re-auth screens when CAPTCHA is active; never loaded in learning workspaces or code sandboxes. |
| **Runtime Asset CDN (`cdn.jsdelivr.net` or `VITE_RUNTIME_ASSETS_BASE_URL`)** | Standard HTTP request metadata (IP, User-Agent, requested package URL) when installing Python or C/C++ compilers | jsDelivr CDN (or custom host) | jsDelivr (or self-hosted operator) | Downloads SHA-256 verified Pyodide (`13.8 MB`) and YoWASP Clang/LLVM WASI (`104.4 MB`) packages on demand. |
| **Browser `sessionStorage` / `localStorage`** | Auth tokens (`sessionStorage` by default; `localStorage` if "Stay signed in"), `algolens_just_signed_in`, sync consent flag, progress/bookmarks/activity cache, **local-only** Developer Studio projects/drafts, coding analytics, benchmark/experiment histories, recent workspaces | User's browser | User (local device) & App client code | Browser tokens are client-managed, not HttpOnly cookies. Deleting hosted account data clears the active browser only, not other devices. |
| **Browser `IndexedDB` (`algolens-runtime-cache`)** | Cached SHA-256 verified WASM runtime binaries | User's browser | User (local device) | Isolated from user projects and auth data. |
| **Service Worker (`algolens-shell-v5.0.1`)** | Same-origin static shell files (`index.html`, assets, manifest, sandboxes) | User's browser Cache Storage | App client code | Strictly excludes `/auth/`, `/rest/`, `/functions/`, `Authorization`-header requests, and query-string URLs. |

---

## 2. Direct Official Provider Privacy Links (Verified)

Included directly on `/#/privacy`:

- **Supabase Privacy Policy:** https://supabase.com/privacy
- **Cloudflare Privacy Policy:** https://www.cloudflare.com/privacypolicy/
- **Cloudflare Turnstile Privacy Addendum:** https://www.cloudflare.com/trust-hub/turnstile-privacy-addendum/
- **Google Privacy Policy (Gmail SMTP):** https://policies.google.com/privacy
- **jsDelivr Privacy Policy (default runtime CDN):** https://www.jsdelivr.com/terms/privacy-policy

---

## 3. Data Export & Permanent Account Deletion Accuracy

### 3.1 JSON Data Export (`AccountSettingsPage.jsx` -> `buildAccountExportPayload`)
- Exports: `schemaVersion`, `exportedAt`, `product`, `account` (`id`, `maskedEmail`, `maskedPhone`, `createdAt`), `profile` (`displayName`, `hasAvatar`, `updatedAt`), `learningProgress`, `savedAlgorithmIds`, `recentActivity`, `dailyActivity`, `recentWorkspaces`, and `preferences`.
- **Never exports:** raw email/phone, passwords, password hashes, OTPs, session tokens, or local Developer Studio source files/IndexedDB caches.

### 3.2 Permanent Account Deletion (`AccountSecurityPage.jsx` -> `delete-account` Edge Function)
Verified against `supabase/functions/delete-account/handler.ts` and `security.ts`:
1. Requires active, non-revoked session verified against `auth.sessions` via `algolens_verify_active_session`.
2. Requires session-bound recent authentication (`amr` + `session_id`) within **15 minutes** (via password or email OTP re-verification).
3. Requires explicit typed confirmation phrase `DELETE_MY_ACCOUNT`.
4. Issues and atomically claims a 5-minute, single-use, session-bound SHA-256 challenge token (`account_deletion_challenges`) with 60-second lease locking and concurrent avatar-upload blocking (`algolens_avatar_write_allowed`).
5. Performs paginated, subfolder-aware cleanup of all `avatars/<userId>/...` storage objects before and after calling `auth.admin.deleteUser(user.id)` (which cascades in PostgreSQL to `profiles`, `user_preferences`, `user_algorithm_progress`, `user_saved_algorithms`, `user_learning_activity`, and `account_deletion_challenges`).
6. Clears profile caches, account-scoped `localStorage` keys for that user in the active browser, and local auth session storage.

### 3.3 Known Differences Between Repository Code & Deployed Backend
- `supabase/functions/delete-account/security.ts` defines `DEFAULT_ALLOWED_ORIGINS` as `['https://bytecraft0.github.io', 'http://localhost:5173', 'http://localhost:4173']` (it does **not** hardcode `https://algolens-ezc.pages.dev`). Production Cloudflare Pages CORS relies on the `ALLOWED_ORIGINS` secret in the deployed Supabase Edge Function.
- As documented in `ACCOUNT_SECURITY_AND_PRIVACY.md`, live equivalence between the repository `delete-account` Edge Function and the deployed production function—and live disposable-account deletion on the production Supabase project—have not yet been re-verified post-Cloudflare-deploy.
- External Storage removal and Auth deletion cannot be wrapped in one atomic SQL transaction (mitigated by pre/post sweeps, upload gating, and bounded challenge recovery).

---

## 4. Privacy Contact & Operational Requirements

- `VITE_PRIVACY_CONTACT` mechanism is preserved (`getPrivacyContact()` validates email format and rejects empty or `.invalid`/`example.*` placeholders).
- Intended contact: `algolens.5.0@gmail.com`.
- Supports: privacy questions, data access/correction requests, data export assistance, account deletion support, and security concerns.
- **Requirement:** The owner must confirm active monitoring of `algolens.5.0@gmail.com` before public registration is enabled. No specific response-time commitment is published without owner approval.
