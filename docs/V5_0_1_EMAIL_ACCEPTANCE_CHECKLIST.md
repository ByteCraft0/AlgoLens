# AlgoLens v5.0.1 — Email Capacity, Reliability & Acceptance Reference

> **Consolidated Acceptance Procedure:** The executable test matrix for isolated registration, OTP, password recovery, resend cooldown, multi-provider email delivery, email change, and CAPTCHA checks has been consolidated into [V5_0_1_FINAL_MANUAL_ACCEPTANCE_CHECKLIST.md](V5_0_1_FINAL_MANUAL_ACCEPTANCE_CHECKLIST.md) (Sections 2 and 3). This document retains the SMTP baseline and personal-Gmail deliverability/privacy risk analysis.

## 1. Current SMTP & Auth Rate-Limit Baseline

- **Backend:** Supabase Free.
- **Email Provider:** Existing Gmail custom SMTP on port `465`.
- **Verified Dashboard Findings (December 16, 2026):**
  - Email authentication and email confirmation are enabled; public registration, anonymous authentication, and phone authentication remain disabled.
  - Privacy mailbox (`algolens.5.0@gmail.com`) access and monitoring are user-confirmed.
  - Gmail shows no configured forwarding address, POP is disabled, and IMAP deletion behavior is configured to archive messages.
  - **Caveats:** These Gmail settings do **not** prove Google/Gmail internal retention periods for Sent, Archived (`All Mail`), Trash, or bounce/delivery logs, and do **not** prove the absence of all forwarding rules (e.g., filter-based forwarding, delegates, or OAuth apps).
- **Supabase Auth Settings:**
  - Secure email and password changes enabled; email confirmation required.
  - Minimum password length: `8` characters.
  - Email OTP: `6` digits; OTP expiration: `600` seconds (`10` minutes).
  - Email sending allowance (Supabase Auth): `30` emails/hour.
  - Email resend interval: `60` seconds (frontend `OTPInput` cooldown aligned to `60s`).
  - Signup/sign-in requests: `30` per 5 minutes per IP.
  - Token verification: `30` per 5 minutes per IP.

## 2. Risks of Using a Personal Gmail Sender for Transactional Auth Emails

> **Critical Operational Warning:** Supabase's 30 emails/hour allowance does **not** guarantee Gmail SMTP will accept, send, or deliver 30 emails/hour or sustained daily traffic.

1. **Unverified Real-World Deliverability & Quotas:** Personal Gmail accounts enforce undisclosed, dynamic anti-spam and automated-sending limits that can be lower than or differ from Workspace/transactional limits. Exceeding them can trigger temporary 24-hour SMTP lockouts (`421` / `550` errors) without notice.
2. **Sender Reputation & Spam Filtering:** Personal `@gmail.com` addresses lack custom-domain SPF/DKIM/DMARC alignment with `algolens-ezc.pages.dev`, increasing the likelihood that confirmation, OTP, or recovery emails land in recipient Spam/Promotions folders (especially for institutional `.edu` or corporate domains).
3. **Credential / App Password Fragility:** Gmail SMTP access depends on the sender Google account's security state, 2FA/App Password validity, and Google account standing. Any account lock or password rotation immediately breaks all signup, OTP login, email change, and password reset flows.
4. **Privacy / Mailbox Exposure:** Bounces, out-of-office replies, Sent folder copies, and Archived messages (`IMAP deletion -> archive`) accumulate recipient email addresses in the personal Gmail mailbox; internal Google retention remains unresolved.
5. **Recommendation (Zero-Cost Path):** Execute the consolidated multi-provider email delivery checks in [V5_0_1_FINAL_MANUAL_ACCEPTANCE_CHECKLIST.md](V5_0_1_FINAL_MANUAL_ACCEPTANCE_CHECKLIST.md) under low-volume controlled testing in an isolated environment. If public traffic grows beyond personal Gmail reliability, evaluate free transactional SMTP tiers (with a verified domain if acquired later) without breaking the zero-recurring-cost constraint.
