# AlgoLens v5.0.1 — Eligibility, Consent & Provider-Terms Decision Record

**Status:** Open / Pending Owner & Trusted-Adult / Legal Advisor Review
**Current Registration State:** **CLOSED** (`VITE_AUTH_SIGNUP_ENABLED=false`; Supabase **"Allow new users to sign up"** remains **OFF**)
**Legal Approval Status:** **NOT LEGALLY APPROVED FOR PUBLIC REGISTRATION**

---

## 1. Context & Problem Statement

AlgoLens is a public educational platform for Data Structures and Algorithms that is likely to attract both **adult learners** and **minors** (middle school, high school, and university students). Opening self-service public registration triggers legal, safeguarding, and service-provider eligibility obligations that cannot be resolved solely through frontend code.

## 2. Explicit Technical & Policy Guardrails Enforced in v5.0.1

The owner has selected an initial **18+ registration model** (free educational access, email-only registration, mandatory email verification, mandatory CAPTCHA where supported, optional cloud sync, no ads/payments/paid infrastructure) and reported completing the operating-arrangement review. However, owner confirmation is **not** independent legal verification. Accordingly, the codebase enforces:

1. Explicit visible 18+ eligibility statement and initially unchecked self-attestation checkbox (`"I confirm that I am 18 years of age or older."`), clearly labeled as self-attestation rather than verified proof of age or parental consent.
2. Separate, unpreselected required controls for 18+ eligibility self-attestation, Terms of Use acceptance, and Privacy Notice acknowledgment, strictly distinct from optional cloud synchronization consent.
3. No collection of full dates of birth, ages, school records, or identity documents.
4. No encouragement to misrepresent age.
5. Authoritative server-side policy acceptance storage (`public.user_policy_acceptances`, `public.policy_versions`), server-determined acceptance `source` (`'signup'` strictly from `algolens_handle_new_user()`), authenticated RPC recording (`algolens_record_policy_acceptances`), and Postgres `Before User Created` Auth Hook (`algolens_before_user_created`) prepared in local migration `20261216000001_algolens_policy_acceptances_and_registration_gate.sql` (not yet deployed; Free-plan hook compatibility must be verified live).
6. Existing accounts preserved without forcing false 18+ adult attestation, without auto-classifying existing users as adults, and without fabricating historical acceptance or retroactive timestamps (`PolicyAcceptanceGate` requests only Terms & Privacy for pre-migration accounts while existing-account 18+ transition policy remains an outstanding owner/advisor decision; export and deletion remain accessible).
7. Public registration (`VITE_AUTH_SIGNUP_ENABLED=false`) remains **closed** by default until migration approval, live controlled acceptance testing, and independent advisor/legal sign-off where required.

---

## 3. Decisions Required Before Opening Public Registration

| Decision Area | Open Questions & Risks | Required Reviewers | Blocker Status |
|---|---|---|---|
| **1. Operator & Legal Entity Capacity** | Owner reported completing operating-arrangement review, but independent legal verification of named operator/controller capacity for publishing Terms and accepting provider DPAs/ToS is not independently verified. | Owner + Trusted Adult / Legal Advisor | **Pending Independent Verification** |
| **2. Applicable Privacy & Youth Laws** | Owner selected an initial 18+ registration model; applicable jurisdiction rules (e.g., India DPDP Act, US COPPA, EU/UK GDPR-K) and whether self-attestation is sufficient under local law remain subject to advisor confirmation. | Owner + Trusted Adult / Legal Advisor | **Pending Advisor Confirmation** |
| **3. Youth / Parental Consent & Existing-Account Transition** | Initial launch restricts **new** registration to 18+ via self-attestation. How **existing accounts** created prior to launch should be treated (e.g., whether pre-existing learners remain grandfathered, require separate review, or require later transition) is **not yet decided/documented**; existing accounts are neither forced to attest 18+ nor auto-classified as adults. | Owner + Trusted Adult / Legal Advisor | **Pending Advisor Confirmation & Existing-Account Policy Decision** |
| **4. Provider Terms Eligibility** | Confirm that **Cloudflare Free**, **Cloudflare Turnstile**, **Supabase Free**, **Gmail Custom SMTP** (personal `@gmail.com`), and **jsDelivr** terms permit the intended public educational launch without violating personal-account or acceptable-use terms. | Owner + Trusted Adult / Advisor | **Pending Independent Verification** |
| **5. Authoritative Policy Acceptance & Backend Hook** | Local migration `20261216000001_algolens_policy_acceptances_and_registration_gate.sql` implements `public.user_policy_acceptances`, `public.policy_versions`, server-determined `source` RPCs, `AS RESTRICTIVE` sync gates, and `algolens_before_user_created` Postgres Auth Hook (pending owner approval, DB execution verification, and live Supabase Free hook verification). | Owner | **Prepared Locally — Requires Approval & Live Verification** |

---

## 4. Implemented Server-Side Policy Acceptance & Registration Enforcement (Local Migration — Not Yet Deployed)

Local migration `supabase/migrations/20261216000001_algolens_policy_acceptances_and_registration_gate.sql` implements:
1. **`public.policy_versions`** — Server-controlled current versions for `'terms'`, `'privacy'`, and `'eligibility_18_plus'` (`read-only` to `authenticated`, writable only via `service_role`/migrations).
2. **`public.user_policy_acceptances`** — `id`, `user_id` (`ON DELETE CASCADE`), `policy_type`, `policy_version`, server-generated `accepted_at`, server-determined `source` (`'signup' | 'policy_update' | 'existing_account_acknowledgment'`), `UNIQUE (user_id, policy_type, policy_version)`, protected with `FORCE ROW LEVEL SECURITY` (`SELECT` own rows only; zero direct client `INSERT`/`UPDATE`/`DELETE`).
3. **`public.algolens_before_user_created(event jsonb)`** — `Before User Created` Postgres Auth Hook with strict SQL NULL-safe validation (`IS DISTINCT FROM`) rejecting anonymous/phone creation, missing/malformed confirmations, JSON null/wrong types, or outdated policy versions before `auth.users` insertion (live Free-plan availability & payload compatibility must be verified before launch).
4. **`public.algolens_record_policy_acceptances(...)` & `public.algolens_get_policy_acceptance_status()`** — Authenticated `SECURITY DEFINER` RPCs deriving `auth.uid()`, validating versions against `public.policy_versions`, setting `accepted_at := now()`, and determining `source` strictly server-side (`'policy_update'` vs `'existing_account_acknowledgment'`; never `'signup'`).
5. **RLS Sync Gate (`AS RESTRICTIVE` + updated policies)** — Requires `algolens_user_has_current_policy_acceptances((select auth.uid()))` (including verified `email_confirmed_at`) on `INSERT`/`UPDATE` for synced tables and avatar uploads while preserving `SELECT` (export) and `DELETE` (account deletion).

---

## 5. Final Determination

**Decision:** Keep `VITE_AUTH_SIGNUP_ENABLED=false` and Supabase **"Allow new users to sign up" OFF** in production until every blocker in Section 3 is formally reviewed, documented, and signed off by the project owner and appropriate trusted adult/advisor.
