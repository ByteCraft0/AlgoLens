# AlgoLens v5.0.1 — Policy & Launch Approval Checklist

**Rule:** Public registration (`VITE_AUTH_SIGNUP_ENABLED=false` and Supabase **"Allow new users to sign up"**) MUST remain **OFF** until every applicable gate below is explicitly reviewed and signed off.

## 1. Owner Approval Gates

| # | Item | Current Status | Owner Decision / Notes | Approved? |
|---|---|---|---|---|
| 1 | **Privacy Contact Monitoring (`VITE_PRIVACY_CONTACT`)** | `algolens.5.0@gmail.com` configured in code/docs; active monitoring unconfirmed here. | Confirm mailbox access, 2FA security, and monitoring cadence for privacy, access, correction, export, deletion, and security reports. Set approved response expectations (if any). | [ ] |
| 2 | **Draft Terms of Use (`/terms`)** | Draft implemented at `/#/terms` and `docs/V5_0_1_DRAFT_TERMS_OF_USE.md`. | Approve educational scope, acceptable-use rules, free-tier availability notice, MIT source vs hosted service distinction, and account suspension procedure. | [ ] |
| 3 | **Updated Privacy & Data Notice (`/privacy`)** | Enhanced in `src/pages/PrivacyPage.jsx` with verified provider links and storage/deletion boundaries. | Confirm all described data flows, local/cloud splits, and limitations match the deployed Cloudflare + Supabase + Gmail configuration. | [ ] |
| 4 | **Account Suspension / Moderation Procedure** | Referenced in Draft Terms ("subject to approved procedures"). | Define and approve who may suspend/ban an abusive account in Supabase Auth, under what criteria, and how appeals/contact work. | [ ] |
| 5 | **Server-Side Policy Acceptance Recording** | Proposed in `V5_0_1_ELIGIBILITY_AND_PROVIDER_TERMS_DECISION_RECORD.md` (`public.user_policy_acceptances`), **not** deployed. | Decide whether a versioned server-side acceptance table/migration is required before enabling signup. | [ ] |
| 6 | **Deployed `delete-account` Function & `ALLOWED_ORIGINS` Equivalence** | Repo `DEFAULT_ALLOWED_ORIGINS` lacks `algolens-ezc.pages.dev`; relies on Edge Function `ALLOWED_ORIGINS` secret. | Confirm live Edge Function code matches repo `handler.ts`/`security.ts` and `ALLOWED_ORIGINS` includes `https://algolens-ezc.pages.dev`. | [ ] |

## 2. Trusted-Adult / Legal / Advisor Review Gates

| # | Item | Current Status | Reviewer Notes | Approved? |
|---|---|---|---|---|
| 7 | **Operator Capacity & Provider Terms Eligibility** | Blocked — unverified. | Verify project operator meets age/legal capacity requirements for Cloudflare Free, Cloudflare Turnstile, Supabase Free, and Gmail SMTP terms. | [ ] |
| 8 | **Jurisdiction, Controller Identity & Disclaimers** | Intentionally omitted from Draft Terms. | Determine whether operator identity, governing jurisdiction, or warranty/liability clauses must be added to `/terms` and `/privacy`. | [ ] |
| 9 | **Age Eligibility & Youth / Parental Consent Rules** | Intentionally not fabricated; signup closed. | Determine applicable minimum age rules (e.g., COPPA, GDPR/GDPR-K, India DPDP Act, etc.) and whether parental/guardian or school consent is required. | [ ] |
| 10 | **Personal Gmail SMTP Suitability for Public Traffic** | Documented risk (`V5_0_1_EMAIL_ACCEPTANCE_CHECKLIST.md`). | Confirm whether personal Gmail SMTP is acceptable for initial controlled launch or whether a dedicated free transactional email service with domain SPF/DKIM/DMARC is required first. | [ ] |
