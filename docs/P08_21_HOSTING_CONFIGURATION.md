# Current hosting configuration

Cloudflare Pages hosts the deployed production application.

- Repository: ByteCraft0/AlgoLens
- Production branch: main
- Initial deployed commit: 09d070e
- Node.js: 22
- Build: npm run build
- Output: dist
- Root base path: /
- Public registration: disabled
- Automatic deployments: disabled, owner-confirmed

Use public frontend configuration only. Never expose privileged credentials.

Future deployments require approval and renewed verification of headers, authentication, CORS, supported runtimes and registration restrictions.

---

## Historical record (superseded where inconsistent)

# AlgoLens P08.21 Hosting Configuration

Status: PROPOSED, NOT DEPLOYED. Cloudflare Pages is the preferred static host, subject to current free-plan limits and eligibility. No paid service or custom domain is assumed.

## Proposed build

- Repository: ByteCraft0/AlgoLens; production branch main after approved merge.
- Framework Vite; build npm run build; output dist; repository root.
- Root deployment VITE_BASE_PATH=/; verify actual build assets and routing.
- Public configuration only: VITE_SUPABASE_URL, publishable/anon client key, VITE_AUTH_EMAIL_ENABLED=true, VITE_AUTH_SIGNUP_ENABLED=false, VITE_PRIVACY_CONTACT=algolens.5.0@gmail.com, VITE_AUTH_REDIRECT_URL set to actual approved HTTPS origin. Never include a service-role key, database password or privileged secret.
- Keep production Java execution restricted. Do not advertise five publicly executable languages.

## After real HTTPS URL is established

Configure Supabase Site URL, narrowly scoped callback allowlist and Edge Function ALLOWED_ORIGINS for the actual origin. Remove unnecessary development redirects when appropriate; do not break existing development workflows without review. Verify login, OTP, password recovery and redirect safety. Keep public signup disabled until privacy/eligibility and email delivery are approved.

Inspect actual response headers for root, JS assets, Python and Java sandbox URLs (both .html and extensionless as served), including redirects and overlapping header rules. Main CSP must not allow unsafe-eval or unsafe-inline scripts; Java-specific dynamic evaluation must remain confined to its sandbox. Verify frame restrictions, connect-src, worker/WASM loading, runtime integrity, service worker updates and offline recovery. Test supported runtimes on Chrome and Edge; verify Java public gate. Check account access and cloud sync non-destructively. Do not run the destructive verifier against the existing application project.

Verify free-tier quotas and terms at deployment time. Final URL, actual hosting limits, HTTP headers and browser acceptance are not established by local builds.
