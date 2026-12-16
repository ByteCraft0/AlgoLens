# AlgoLens v5.0.1 — Draft Terms of Use

> **Status:** Draft — **Requires Owner and Trusted-Adult / Advisor Approval** before enabling public registration (`VITE_AUTH_SIGNUP_ENABLED=false` and Supabase **"Allow new users to sign up"** remain **OFF**).
>
> **Important Notice:** This draft reflects the project owner's proposed initial 18+ public registration model and technical implementation (`20261216000001_algolens_policy_acceptances_and_registration_gate.sql`), and intentionally does **not** fabricate a legal entity, governing jurisdiction, liability waiver, or regulatory compliance certification. Independent trusted-adult/advisor review and formal sign-off remain required before opening public registration.

## 1. Registration Eligibility, Free Educational Access & Verification

- **18+ Registration Eligibility:** AlgoLens registration is currently available to individuals aged 18 years or older.
- **Self-Attestation Notice:** The registration eligibility checkbox (`"I confirm that I am 18 years of age or older."`) is a user self-attestation, not independently verified age identification, government ID verification, or parental/guardian consent. Users must not misrepresent their eligibility when registering.
- **Free Educational Access:** AlgoLens is provided free of charge for educational use, with no advertisements, subscriptions, or payments.
- **Email-Only Account Creation & Verification:** Account creation is email-only and requires mandatory email verification before full account activation.

## 2. Educational Purpose

AlgoLens is an interactive computer science education platform ("The Instrument Bench") designed to help learners visualize algorithms and data structures, study multi-language reference implementations, complete practice challenges, and experiment in browser-based laboratories and Developer Studio.

## 2. Account Responsibilities

- Provide an email address that you own or are authorized to access for verification, sign-in, and recovery.
- Keep your password, one-time verification codes (OTPs), and signed-in browser sessions confidential.
- Do not share accounts or access another user's account without authorization.
- Notify the support contact promptly if you suspect unauthorized access to your account.

## 3. Appropriate Use of Authentication and Email Services

- Use sign-in, OTP, verification resend, and password recovery features solely for genuine access to your own account.
- Do not submit automated traffic, spam, credential-stuffing attempts, or repeated verification emails targeting third-party addresses.
- Do not attempt to bypass Cloudflare Turnstile bot protection, authentication rate limits, or Row Level Security (RLS).

## 4. Prohibition of Automated Abuse, Spam, Unauthorized Access, and Interference

You may not:

- Use automated scripts, bots, or scrapers to abuse authentication endpoints, exhaust free-tier quotas, or degrade service availability.
- Probe, scan, or attempt unauthorized access to backend databases, storage buckets, Edge Functions, or other users' private records.
- Interfere with other learners' access or impersonate another person or organization.

## 5. Acceptable Use of Browser-Based Code Execution

- Code Studio, algorithm playgrounds, and laboratories execute supported languages locally in your browser using isolated Web Workers and sandboxed frames subject to instruction, memory, and timeout limits.
- Use code-execution features strictly for lawful educational learning and experimentation.
- Do not attempt to escape browser sandboxes, exploit worker/iframe boundaries, or intentionally craft resource-exhaustion payloads.
- Do not enter passwords, API keys, tokens, or sensitive personal information into sample programs or inputs.

## 6. Intellectual Property, Third-Party Licenses & Hosted Service Distinction

- **MIT-Licensed Source Code:** The AlgoLens source code repository is distributed under the [MIT License](../LICENSE). Rights under the MIT License apply to copying, modifying, and distributing the software code in accordance with that license.
- **Hosted Service Distinction:** The MIT License for the source code does **not** grant unrestricted rights to operate on or consume the hosted deployment (`https://algolens-ezc.pages.dev`), its Supabase backend, Cloudflare Turnstile/Pages resources, Gmail SMTP sending capacity, operator accounts, or other users' data. Use of the hosted service remains subject to these Terms of Use and infrastructure limits.
- **Third-Party Software:** AlgoLens uses or fetches third-party open-source packages under their respective licenses, including React, Vite, Supabase JS, Monaco Editor (`MIT`), Pyodide (`MPL-2.0`) and CPython (`PSF-2.0`), YoWASP Clang/LLVM WASI (`ISC`, `Apache-2.0 WITH LLVM-exception`, `MIT`, `BSD`), and OpenJDK/TeaVM components where enabled in local development (`Apache-2.0`, `GPL-2.0-with-classpath-exception`).

## 7. Service Availability & Free-Tier Infrastructure Limitations

The hosted AlgoLens service runs on free-tier infrastructure (Cloudflare Pages Free, Cloudflare Turnstile, Supabase Free, and Gmail custom SMTP) with provider-enforced bandwidth, database, storage, and email quotas (including Supabase Auth's 30 emails/hour ceiling and undisclosed Gmail SMTP limits). Access is provided on a best-effort educational basis without an uptime guarantee or service-level agreement; features, quotas, or public registration may be throttled or paused if limits or security incidents occur. **Absence of Managed Recovery Guarantees:** On the current Supabase Free plan, user-accessible scheduled database backups and Point-in-Time Recovery (PITR) are unavailable, and AlgoLens cannot guarantee managed database rollback or recovery for deleted or corrupted hosted records.

## 8. Account Suspension or Termination for Misuse

To protect learners and shared infrastructure, accounts involved in automated abuse, spam, security probing, or material violations of these Terms may be suspended, restricted, or terminated subject to owner-approved moderation and incident-response procedures.

## 9. User Data Export & Account Deletion

- Signed-in users can export sanitized learning records as JSON in **Account Settings** (`/account/settings`) and are encouraged to keep personal copies if desired.
- Signed-in users can permanently delete their hosted account records in **Security & Sessions** (`/account/security`), subject to active session verification, recent authentication within 15 minutes, typed confirmation (`DELETE_MY_ACCOUNT`), and single-use challenge authorization.
- Because the current Supabase Free plan does not provide user-accessible scheduled backups or Point-in-Time Recovery (PITR), permanent account deletion is irreversible once executed, while third-party provider logs, unresolved provider-internal retention, and local browser storage on other devices remain subject to the limitations documented in the [Privacy & Data Flow Documentation](V5_0_1_PRIVACY_AND_DATA_FLOW_DOCUMENTATION.md).

## 10. Support & Privacy Contact

- Configured deployment contact (`VITE_PRIVACY_CONTACT`): `algolens.5.0@gmail.com` (mailbox access and monitoring user-confirmed December 16, 2026).
- Use this contact for privacy questions, data access or correction requests, JSON export assistance, account deletion support, and security or abuse reports.
- No specific response-time SLA is promised unless separately approved by the owner.

## 11. Changes to the Service and Policies

- The project owner may update the hosted service, runtime restrictions, these Terms of Use, or the Privacy Notice as AlgoLens evolves, with an updated revision/effective date published on `/#/terms` and `/#/privacy`.
- **Material Policy Changes:** For material changes to these Terms of Use or the Privacy Notice (such as changes affecting user rights, eligibility, acceptable-use obligations, or how personal data is collected, shared, or retained), the project owner will provide appropriate advance notice before the changes take effect (for example, via prominent in-app notice and/or email notice to registered accounts where feasible) and obtain **renewed affirmative acceptance** where required before the updated terms apply to existing accounts.
- Users who do not accept material changes may export their learning records as JSON and permanently delete their hosted account before the effective date.
- Exact advance-notice timelines and the server-side re-acceptance workflow remain part of the pending policy approval and server-side policy-acceptance decision before public registration opens.

## 12. Open Items Requiring Owner & Advisor Sign-Off

- Final review and approval of these draft Terms (including the material-change notice and renewed-acceptance procedure) before public signup is enabled.
- Determination of governing jurisdiction, operator/controller identification, and any required liability/warranty disclaimers.
- Independent trusted-adult / legal advisor verification of the owner-selected 18+ registration model, provider terms eligibility, and any additional youth/consent safeguards required by applicable law (see [Eligibility & Provider-Terms Decision Record](V5_0_1_ELIGIBILITY_AND_PROVIDER_TERMS_DECISION_RECORD.md)).
- Approval and deployment of the local database migration (`supabase/migrations/20261216000001_algolens_policy_acceptances_and_registration_gate.sql`), Before User Created Auth Hook configuration, account suspension/moderation procedure, and mailbox retention schedule.
