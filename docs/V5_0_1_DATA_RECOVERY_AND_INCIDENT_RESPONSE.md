# AlgoLens v5.0.1 — Minimal Data Recovery & Incident-Response Recommendation

**Status:** Operational recommendation aligned with December 16, 2026 verified free-tier dashboard findings.

**Core Privacy Principle:** Do **not** automatically export production personal data (no scheduled `pg_dump`, cron jobs, or automated scripts copying `auth.users`, user emails, or `public.*` user rows to local disks, cloud storage, or third-party destinations).

---

## 1. Current Recovery Baseline (Free-Tier Infrastructure)

Verified in the production dashboards on **December 16, 2026**:
- **Supabase Free PostgreSQL & Storage:** User-accessible scheduled database backups are **not included**, and **Point-in-Time Recovery (PITR) is unavailable**. Managed recovery guarantees are **absent**.
- **Supabase Dashboard Logs:** Accessible for the **last 24 hours** only (longer preset ranges are locked on Free tier).
- **Zero-PII Repository & Bundle Recovery:** Source code, SQL migrations (`supabase/migrations/`), Edge Function code (`supabase/functions/delete-account/`), security headers (`public/_headers`), and environment templates (`.env.example`) are preserved in Git and external git bundles without containing personal data.
- **User-Managed Export:** Individual users can export sanitized personal learning records as JSON in **Account Settings** (`/account/settings`) without exposing passwords, OTPs, or session tokens.

---

## 2. Minimal Data Recovery Recommendation (Without Automated PII Export)

1. **No Automated Bulk PII Exports:**
   - Do **not** create automated database dumps or periodic exports of production `auth.users` or `public.*` personal tables. Automated bulk PII exports create unencrypted secondary data stores, expand breach surface area, and conflict with data-minimization and deletion expectations.
2. **Code, Schema & Frontend Recovery (Zero PII):**
   - Maintain clean Git tags/bundles and verified Cloudflare Pages deployments for rapid frontend rollback (`ROLLBACK_AND_RECOVERY_GUIDE.md` and `V5_0_1_PRODUCTION_ROLLOUT_RUNBOOK.md`).
   - Keep all database schema definitions and RLS policies strictly declarative in `supabase/migrations/` so infrastructure can be rebuilt cleanly without storing user data in source backups.
3. **Strict Pre-Change Discipline:**
   - Never run database resets or destructive scripts against the production Supabase project.
   - Before any future non-trivial production migration or destructive admin maintenance:
     - Prefer upgrading to a tier with managed encrypted backups/PITR if user growth warrants recovery guarantees; **or**
     - Obtain explicit owner authorization for a one-off, narrowly scoped, encrypted, locally secured pre-migration snapshot only if strictly necessary, and delete it on a defined short retention schedule once the migration is verified.
4. **Transparent User Expectations:**
   - Clearly communicate on `/privacy`, `/terms`, and `/account/security` that AlgoLens operates on free-tier infrastructure without managed database recovery guarantees, and encourage learners to keep local JSON exports if they wish to preserve their own learning history.

---

## 3. Minimal Incident-Response Procedure

### Step 1 — Immediate Containment (< 5 minutes)
1. **Close Public Registration (Authoritative):** In **Supabase Dashboard → Authentication → Providers → Email**, verify or toggle **"Allow new users to sign up"** **OFF** (blocks all `/auth/v1/signup` and `shouldCreateUser: true` OTP creation immediately).
2. **Keep Frontend Signup Closed:** Ensure `VITE_AUTH_SIGNUP_ENABLED=false` in Cloudflare Pages if any frontend rollout is active.
3. **Never Disable CAPTCHA While Signup Is Open:** Follow the mandatory safety order in `V5_0_1_PRODUCTION_ROLLOUT_RUNBOOK.md` (close signup first before touching Turnstile enforcement).
4. **Rotate Compromised Secrets / Revoke Sessions (If Applicable):**
   - Rotate compromised Turnstile Secret Key, Gmail App Password, or Supabase service keys only in server/dashboard secret stores (never `VITE_*`).
   - Revoke affected sessions or disable abusive accounts in Supabase Auth per owner-approved moderation rules.

### Step 2 — Preserve Evidence Within the 24-Hour Dashboard Window
- Because Supabase Free Dashboard logs are accessible only for the **last 24 hours** (longer ranges are locked), inspect **Auth**, **Postgres**, and **Edge Function** logs immediately upon detecting an incident.
- Inspect Cloudflare Turnstile/Pages security status and Gmail sender bounce/alert notices (`algolens.5.0@gmail.com`).
- Record only minimal technical indicators (timestamps, HTTP status codes, error codes such as `429` or `captcha_failed`, affected endpoints) in incident notes—avoid copying raw user emails, tokens, or PII unless strictly required for remediation.

### Step 3 — Assess Scope, Remediate & Communicate
1. **Abuse / Quota Exhaustion (No Data Exposure):** Keep signup closed, inspect rate limits and Turnstile configuration, check Gmail SMTP status for 24-hour blocks, and keep existing users' login/sessions intact where safe.
2. **Potential Unauthorized Access or Data Exposure:** Escalate immediately to the project owner and trusted adult/legal advisor to determine containment, impacted records, and any legally required user or regulatory notification.
3. **Post-Incident Verification:** Verify `FORCE ROW LEVEL SECURITY`, `delete-account` Edge Function `ALLOWED_ORIGINS` and code equivalence, and Cloudflare Pages CSP headers before restoring normal operations.
