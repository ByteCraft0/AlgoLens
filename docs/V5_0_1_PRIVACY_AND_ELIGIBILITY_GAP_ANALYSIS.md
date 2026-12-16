# AlgoLens v5.0.1 — Privacy & Eligibility Gap Analysis

**Important Notice:** This document is a technical privacy and data-flow inventory prepared for owner review. It is **not** legal advice, a regulatory compliance certification, or a legal clearance for public registration. Public registration (`VITE_AUTH_SIGNUP_ENABLED=false` and Supabase server signup toggle) must remain closed until the owner and any appropriate trusted adult/advisor complete the review items below.

## 1. Data Processing Inventory by Subprocessor / Component

| Component / Provider | Data Processed | Purpose | Storage / Retention Notes |
|---|---|---|---|
| **Supabase Auth** | Email address, salted password hash (if password auth chosen), OTP verification state, session metadata (`auth.sessions`), IP/rate-limit telemetry | Authentication, email verification, password recovery, session management | Hosted in Supabase Free project. Credentials/OTPs never copied into application tables. |
| **Supabase PostgreSQL & Storage** | User UUID, optional `display_name` (max 80 chars), optional private avatar image (`avatars` bucket, max 2 MB PNG/JPEG/WebP), theme/motion preferences, algorithm progress, bookmarks, activity timestamps (`profiles`, `user_preferences`, `user_algorithm_progress`, `user_saved_algorithms`, `user_learning_activity`) | Cross-device account personalization & cloud sync (when enabled) | Enforced per-user via Row Level Security (`auth.uid()`). On the current Supabase Free plan, user-accessible scheduled backups and PITR are unavailable (no managed recovery guarantees). Supabase Assistant third-party AI data-sharing opt-in is disabled. Dashboard logs are accessible for 24h (longer presets locked); internal provider retention remains unresolved. |
| **Gmail Custom SMTP (Port 465)** | Recipient email address, transactional verification/recovery message content, mail headers/delivery logs | Sending 6-digit signup codes, confirmation links, OTP login codes, email change confirmations, password reset emails | Mailbox access/monitoring confirmed (Dec 16, 2026); no configured forwarding address shown, POP disabled, IMAP deletion set to archive. Does not prove Google/Gmail internal retention periods or rule out filter-based forwarding/delegates. |
| **Cloudflare Pages** | HTTP request metadata (IP address, user-agent, requested URL/headers, TLS metadata) | Serving static frontend assets and enforcing `_headers` security policies | Cloudflare Web Analytics is disabled and Pages Functions metrics show no data for the inspected range; however, disabled Web Analytics does not prevent edge infrastructure or security metadata processing. Internal retention remains unresolved. |
| **Cloudflare Turnstile (`AlgoLens-Production`)** | Browser/environment telemetry, IP/TLS signals, challenge interaction state, ephemeral verification token (loaded **only** on authentication screens when CAPTCHA is active) | Bot and automated signup/login/recovery abuse prevention | Loaded lazily on auth screens only; never loaded inside guest/workspace views. Subject to Cloudflare privacy terms. |
| **Local Browser Storage (`localStorage`, `sessionStorage`, `IndexedDB`)** | Session tokens (`sessionStorage` by default; `localStorage` if "Stay signed in" checked), account-scoped learning progress, Developer Studio code projects, cached WASM/Pyodide runtime binaries | Offline resilience, session persistence, client-side code execution | Persists on user device until signed out, cleared by user, or browser storage is evicted. Deleting hosted Supabase account data does **not** wipe other devices' local browser storage. |

## 2. Existing Account Deletion, Export & Disclosure Capabilities

- **JSON Data Export:** Available in Account Settings (`AccountSettingsPage.jsx`) — exports sanitized local/profile learning records without passwords, OTPs, or session tokens.
- **Permanent Account Deletion:** Available in Security & Sessions (`AccountSecurityPage.jsx`) via the `delete-account` Supabase Edge Function (`supabase/functions/delete-account/handler.ts`). Requires active session, recent authentication within 15 minutes (password or OTP re-verification), typed confirmation (`DELETE_MY_ACCOUNT`), and single-use challenge token. Removes Auth user (cascading to all 5 user tables) and `avatars` storage objects.
- **In-App Privacy Page (`src/pages/PrivacyPage.jsx`):** Now explicitly discloses Supabase Auth/DB/Storage, Cloudflare Pages, Cloudflare Turnstile bot protection, Gmail/SMTP transactional email delivery, local browser storage/execution, JSON export/account deletion limits, and pending owner eligibility/terms review.
- **Registration Form Link (`src/pages/SignupPage.jsx`):** Includes an explicit link to `/privacy` prior to account creation.

## 3. Identified Gaps Requiring Owner & Trusted-Adult Review Before Public Launch

1. **Privacy Contact Operations (`VITE_PRIVACY_CONTACT`):**
   - Access and active monitoring of `algolens.5.0@gmail.com` are user-confirmed (December 16, 2026). Formal mailbox retention/purge rules, filter/delegate review, and approved response expectations remain pending.
2. **Age Eligibility & Parental Consent:**
   - AlgoLens is an educational DSA platform that may attract students and minors.
   - Owner and trusted adult/legal advisor must determine minimum eligible age (e.g., under local/regional rules such as COPPA, GDPR/GDPR-K, India DPDP Act, etc.), whether parental/guardian consent or school authorization is required, and what age-gate or eligibility attestation (if any) must be shown before enabling registration.
   - *No age threshold or consent checkbox has been fabricated in v5.0.1.*
3. **Terms of Use & Acceptable Use:**
   - Draft Terms (`V5_0_1_DRAFT_TERMS_OF_USE.md` and `/terms`) include educational use, suspension/termination, free-tier availability without managed recovery guarantees, and advance notice plus renewed acceptance where required for material policy changes; final policy approval remains pending.
4. **Data Retention & Provider-Internal Retention Disclosures:**
   - Dashboard inspection (Dec 16, 2026) confirmed no user-accessible scheduled Supabase Free backups, no PITR, 24-hour Supabase dashboard log access, disabled Supabase Assistant AI opt-in, disabled Cloudflare Web Analytics, and Gmail POP disabled / IMAP archive. Internal provider retention periods across Supabase, Cloudflare, and Google/Gmail remain unresolved.
5. **Turnstile & Third-Party Privacy Links:**
   - Decide whether `/privacy` should include direct links to Cloudflare's Privacy Policy and Supabase's Privacy Policy for complete third-party transparency.
6. **Provider Account Eligibility:**
   - Verify Cloudflare Free, Cloudflare Turnstile, Supabase Free, and Gmail SMTP account terms permit the expected public educational usage volume without violating personal-account or free-tier terms.

## 4. Recommendation

Keep `VITE_AUTH_SIGNUP_ENABLED=false` and Supabase **"Allow new users to sign up" OFF** until every gap in Section 3 is reviewed and formally signed off by the project owner and trusted adult/advisor.
