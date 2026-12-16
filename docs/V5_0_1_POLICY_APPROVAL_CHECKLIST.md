# AlgoLens v5.0.1 — Policy & Launch Approval Checklist

**Rule:** Public registration (`VITE_AUTH_SIGNUP_ENABLED=false` and Supabase **"Allow new users to sign up"**) MUST remain **OFF** until every applicable gate below is explicitly reviewed and signed off.

## 1. Owner Approval Gates

| # | Item | Current Status | Owner Decision / Notes | Approved? |
|---|---|---|---|---|
| 1 | **Privacy Contact Monitoring (`VITE_PRIVACY_CONTACT`)** | `algolens.5.0@gmail.com` access and active monitoring **user-confirmed** (Dec 16, 2026). | Confirm 2FA security, filter/delegate audit, mailbox retention/purge rules, and approved response expectations (if any) before final sign-off. | [ ] |
| 2 | **Draft Terms of Use (`/terms`)** | Draft updated at `/#/terms` and `docs/V5_0_1_DRAFT_TERMS_OF_USE.md` (includes no managed recovery guarantees and material-change notice/renewed acceptance). | Approve educational scope, acceptable-use rules, free-tier limits, MIT source vs hosted service distinction, material-change procedure, and account suspension procedure. | [ ] |
| 3 | **Updated Privacy & Data Notice (`/privacy`)** | Updated in `src/pages/PrivacyPage.jsx` and `docs/PRIVACY_NOTICE_DRAFT.md` with Dec 16, 2026 dashboard findings. | Confirm all described data flows, absence of Free-tier scheduled backups/PITR, 24h dashboard log vs internal retention distinction, disabled Web Analytics vs infra metadata, and Gmail caveats. | [ ] |
| 4 | **Account Suspension / Moderation Procedure** | Referenced in Draft Terms ("subject to approved procedures"). | Define and approve who may suspend/ban an abusive account in Supabase Auth, under what criteria, and how appeals/contact work. | [ ] |
| 5 | **Server-Side Policy Acceptance & Auth Hook Migration** | Implemented locally in `supabase/migrations/20261216000001_algolens_policy_acceptances_and_registration_gate.sql` (`public.user_policy_acceptances`, `public.policy_versions`, RPCs, and `algolens_before_user_created` Postgres Auth Hook); **not** deployed to production. | Review migration SQL, approve deployment, apply to production DB, and enable `Before User Created` hook in Supabase Dashboard before enabling signup. | [ ] |
| 6 | **Deployed `delete-account` Function & `ALLOWED_ORIGINS` Equivalence** | Repo `DEFAULT_ALLOWED_ORIGINS` now includes `https://algolens-ezc.pages.dev`, and cascade comment covers `user_policy_acceptances`. | Confirm live Edge Function code matches repo `handler.ts`/`security.ts` and `ALLOWED_ORIGINS` includes `https://algolens-ezc.pages.dev`. | [ ] |

## 2. Trusted-Adult / Legal / Advisor Review Gates

| # | Item | Current Status | Reviewer Notes | Approved? |
|---|---|---|---|---|
| 7 | **Operator Capacity & Provider Terms Eligibility** | Blocked — unverified. | Verify project operator meets age/legal capacity requirements for Cloudflare Free, Cloudflare Turnstile, Supabase Free, and Gmail SMTP terms. | [ ] |
| 8 | **Jurisdiction, Controller Identity & Disclaimers** | Intentionally omitted from Draft Terms. | Determine whether operator identity, governing jurisdiction, or warranty/liability clauses must be added to `/terms` and `/privacy`. | [ ] |
| 9 | **Age Eligibility & Youth / Parental Consent Rules** | Intentionally not fabricated; signup closed. | Determine applicable minimum age rules (e.g., COPPA, GDPR/GDPR-K, India DPDP Act, etc.) and whether parental/guardian or school consent is required. | [ ] |
| 10 | **Personal Gmail SMTP Suitability for Public Traffic** | Documented risk (`V5_0_1_EMAIL_ACCEPTANCE_CHECKLIST.md`). | Confirm whether personal Gmail SMTP is acceptable for initial controlled launch or whether a dedicated free transactional email service with domain SPF/DKIM/DMARC is required first. | [ ] |
