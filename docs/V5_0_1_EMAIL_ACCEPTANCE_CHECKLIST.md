# AlgoLens v5.0.1 — Email Capacity, Reliability & Acceptance Checklist

## 1. Current SMTP & Auth Rate-Limit Baseline

- **Backend:** Supabase Free.
- **Email Provider:** Existing Gmail custom SMTP on port `465`.
- **Supabase Auth Settings:**
  - Email provider enabled; Phone/SMS and Anonymous auth disabled.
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
4. **Privacy / Mailbox Exposure:** Bounces, out-of-office replies, and Sent folder copies accumulate recipient email addresses in the personal Gmail mailbox.
5. **Recommendation (Zero-Cost Path):** Before wide public promotion, monitor real delivery under low-volume controlled testing. If public traffic grows beyond personal Gmail reliability, evaluate free transactional SMTP tiers (e.g., Brevo / Resend / Mailgun free tiers with a verified domain if acquired later) without breaking the zero-recurring-cost constraint.

## 3. Controlled Email Acceptance Checklist (Manual Owner Verification)

Perform the following checks sequentially using **controlled test addresses only** (do **not** run bulk sends or intentionally exhaust quotas):

| # | Test Scenario | Expected Outcome | Pass/Fail & Notes |
|---|---|---|---|
| 1 | **Registration Confirmation (Password Signup)** | Signup succeeds, confirmation email arrives in primary inbox within 60s, 6-digit `{{ .Token }}` and `{{ .ConfirmationURL }}` both work, user lands on `/dashboard` after verification. | [ ] |
| 2 | **Registration Confirmation (OTP Without Password)** | `signInWithOtp` (`shouldCreateUser: true`) sends 6-digit code; entering code activates account and establishes session. | [ ] |
| 3 | **External Email Delivery (Multi-Provider)** | Test delivery to at least 2 independent external mailboxes (e.g., another Gmail + Outlook/Proton/university address). Record arrival latency and Inbox vs. Spam placement. | [ ] |
| 4 | **Email OTP Login (Existing Account)** | Existing user receives 6-digit login code and signs in; unregistered email does **not** create an account (`shouldCreateUser: false`) and shows neutral error. | [ ] |
| 5 | **Password Recovery (`ForgotPasswordPage` → `ResetPasswordPage`)** | Neutral confirmation shown in UI; recovery email arrives; link opens `/#/reset-password`; new password saves cleanly and optionally signs out other sessions. | [ ] |
| 6 | **Resend Cooldown (`OTPInput`)** | Button displays `Resend code in 60s` countdown, prevents premature clicks, requires fresh Turnstile check after cooldown reaches 0, and delivers new code. | [ ] |
| 7 | **Spam-Folder & User Guidance** | Verify email templates (`confirm-signup.html`, `magic-link-otp.html`, `reset-password.html`, `email-change.html`) render cleanly in light/dark mail clients and UI prompts users to check spam/junk folders. | [ ] |
| 8 | **Rate-Limit Response Handling** | On simulated/triggered `429` or resend-interval rejection, UI shows `"Too many verification attempts. Please wait a moment before trying again."` and resets Turnstile token cleanly. | [ ] |
| 9 | **SMTP / Delivery Failure Handling** | If Supabase returns an SMTP error, `normalizeAuthError` displays safe user-facing feedback without leaking SMTP host, port, credentials, or stack traces. | [ ] |
| 10 | **Email Change Flow (`AccountSettingsPage`)** | Updating email sends verification to new address; account email remains unchanged until verified. | [ ] |
