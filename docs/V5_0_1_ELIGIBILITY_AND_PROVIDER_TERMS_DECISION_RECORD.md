# AlgoLens v5.0.1 — Eligibility, Consent & Provider-Terms Decision Record

**Status:** Open / Pending Owner & Trusted-Adult / Legal Advisor Review
**Current Registration State:** **CLOSED** (`VITE_AUTH_SIGNUP_ENABLED=false`; Supabase **"Allow new users to sign up"** remains **OFF**)
**Legal Approval Status:** **NOT LEGALLY APPROVED FOR PUBLIC REGISTRATION**

---

## 1. Context & Problem Statement

AlgoLens is a public educational platform for Data Structures and Algorithms that is likely to attract both **adult learners** and **minors** (middle school, high school, and university students). Opening self-service public registration triggers legal, safeguarding, and service-provider eligibility obligations that cannot be resolved solely through frontend code.

## 2. Explicit Technical & Policy Guardrails Enforced in v5.0.1

In accordance with AlgoLens v5.0.1 requirements, the codebase deliberately does **not**:

1. Invent or hardcode an arbitrary minimum age threshold.
2. Treat a generic frontend checkbox as parental/guardian consent.
3. Collect dates of birth, ages, school records, or identity documents without an approved legal necessity and data-minimization design.
4. Implement an age gate that encourages users to misrepresent their age.
5. Treat `localStorage` or frontend checkbox state as authoritative legal evidence of consent.
6. Assume the project operator meets all third-party provider age/entity eligibility requirements.
7. Mark public registration as legally approved.

Public registration (`VITE_AUTH_SIGNUP_ENABLED=false`) remains **closed** by default.

---

## 3. Decisions Required Before Opening Public Registration

| Decision Area | Open Questions & Risks | Required Reviewers | Blocker Status |
|---|---|---|---|
| **1. Operator & Legal Entity Capacity** | Who is the named operator/data controller? Does the operator meet minimum age and legal capacity requirements to publish Terms, accept provider DPAs/ToS, and operate a public user-account service? | Owner + Trusted Adult / Legal Advisor | **BLOCKED — Pending Review** |
| **2. Applicable Privacy & Youth Laws** | Which jurisdictions apply based on operator location and target learners (e.g., India DPDP Act, US COPPA, EU/UK GDPR-K, etc.)? What minimum age without parental consent applies under those laws? | Owner + Trusted Adult / Legal Advisor | **BLOCKED — Pending Review** |
| **3. Youth / Parental Consent Model** | If minors may register, is registration restricted above an approved threshold, restricted to educator/school-provisioned accounts, or subject to a verifiable parental/guardian consent workflow? | Owner + Trusted Adult / Legal Advisor | **BLOCKED — Pending Review** |
| **4. Provider Terms Eligibility** | Confirm that **Cloudflare Free**, **Cloudflare Turnstile**, **Supabase Free**, **Gmail Custom SMTP** (personal `@gmail.com`), and **jsDelivr** terms permit the intended public educational launch and user base without violating personal-account or acceptable-use terms. | Owner + Trusted Adult / Advisor | **BLOCKED — Pending Review** |
| **5. Authoritative Policy Acceptance Storage** | Determine whether versioned server-side acceptance records (`policy_version`, `accepted_at`, `user_id`) are required in PostgreSQL when registration opens and for renewed acceptance of future material policy changes (see Section 4 below). | Owner + Advisor | **Unresolved — Pending Owner Decision** |

---

## 4. Proposed Versioned Server-Side Policy Acceptance Mechanism (Proposal Only — Not Deployed)

Because a frontend checkbox or `localStorage` entry is **not** authoritative evidence of policy acceptance, if owner/advisor review requires recording Terms/Privacy acceptance at registration, the recommended architecture is:

### Proposed Design
1. **Database Table (requires separate migration approval):**
   `public.user_policy_acceptances`:
   - `id uuid primary key default gen_random_uuid()`
   - `user_id uuid not null references auth.users(id) on delete cascade`
   - `policy_type text not null` (`'terms'` | `'privacy'`)
   - `policy_version text not null` (e.g., `'v5.0.1-2026-12-16'`)
   - `accepted_at timestamptz not null default now()`
   - `source text not null default 'signup'` (`'signup'` | `'policy_update'`)
   - `unique (user_id, policy_type, policy_version)`
   - Protected with `FORCE ROW LEVEL SECURITY`: `SELECT` and `INSERT` scoped to `(select auth.uid()) = user_id` (no client `UPDATE`/`DELETE`; cascades on `auth.users` deletion).
2. **Server-Side Binding:**
   - Pass `policy_version` in `signUp` metadata or record via a post-verification authenticated RPC/insert before activating full account sync, rather than trusting unauthenticated client writes.
3. **Implications & Trade-Offs:**
   - Adds a small amount of personal compliance metadata per user (deleted via `ON DELETE CASCADE` on account deletion).
   - Must be accompanied by a clear re-acceptance prompt if future material policy updates bump `policy_version`.
   - **Not implemented or migrated in v5.0.1** per the restriction against deploying unauthorized schema changes or collecting new personal data without approval.

---

## 5. Final Determination

**Decision:** Keep `VITE_AUTH_SIGNUP_ENABLED=false` and Supabase **"Allow new users to sign up" OFF** in production until every blocker in Section 3 is formally reviewed, documented, and signed off by the project owner and appropriate trusted adult/advisor.
