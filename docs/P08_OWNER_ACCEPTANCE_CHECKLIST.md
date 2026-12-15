# AlgoLens P08 Owner Acceptance Checklist

Current checklist (2026-12-15).

- [x] Historical isolated backend RLS/storage/deletion verifier and migration checks passed.
- [x] Local engineering verification, native libraries, browser runtimes and performance passed.
- [x] General owner manual functionality and live email flows reported working; mascot enabled.
- [x] Owner accepted documented coverage shortfall.
- [ ] Final staged/history/dist credential review and visual screenshot inspection.
- [ ] Confirm server signup remains closed, monitored contact, privacy/eligibility, retention, terms and public email capacity.
- [ ] Review exact third-party redistribution obligations and asset provenance.
- [ ] Authorized feature branch commit/push, PR and hosted CI; merge only after approval.
- [ ] Verify actual HTTPS host security headers, Java restriction, runtime and authentication redirects.
- [ ] Official release authorization; no open public registration until separately approved.

Do not run destructive verification against the existing application project. Backup restore has not been rehearsed.

---

## Historical snapshot (superseded where inconsistent)

The following original text is retained for traceability. The current section above controls release status.

# AlgoLens P08 Owner Acceptance Checklist

Updated for **P08.18**.

## Owner-Only Decisions & Actions Required Before Public Release

1. **Java WasmGC Object-Heap Policy Sign-Off:** Confirm acceptance of the documented `java-teavm` limitation (WasmGC object heap has no hard browser byte cap; execution timeout is a deadline, not a hard memory ceiling; mitigated by opaque-origin `sandbox="allow-scripts"` isolated document `/sandboxes/java-sandbox.html`, `connect-src 'none'`, `JAVA_ALLOWED_IMPORTS`, `createSafeTeaVMFunction1`, and `org.teavm.jso` rejection), or toggle `executionEnabled: false` in `src/execution/runtimes/runtimeManifest.js` if a hard object-heap cap is mandatory.
2. **Authoritative Supabase Signup & Auth Configuration (Server-Side):**
   - `VITE_AUTH_SIGNUP_ENABLED=false` only disables the frontend signup UI/flow; it does **not** disable Supabase Auth REST `/signup` API calls.
   - Until public registration is approved, disable **Allow new users to sign up** in Supabase Dashboard -> Authentication -> Providers -> Email (or enforce an auth hook).
   - Verify email-only authentication (`VITE_AUTH_PHONE_ENABLED=false`), 6-digit OTP length, allowed redirect URLs, password recovery redirect, and session expiry settings.
   - Set `VITE_PRIVACY_CONTACT` to a real monitored support/privacy address and finalize minimum age / governing jurisdiction / terms before enabling public registration.
3. **Isolated Supabase RLS verification.** The owner provisioned `algolens-security-test`. Use `scripts/verify-supabase-rls.mjs` after the isolated privilege review and Edge Function deployment. The [P08.20 isolated acceptance runbook](P08_20_ISOLATED_SUPABASE_ACCEPTANCE_PREPARATION.md) contains the session setup, command and cleanup steps. Hosted acceptance is pending.
4. **Static Hosting & Response Headers:**
   - GitHub Pages does not support custom HTTP response headers (`Content-Security-Policy`, `X-Frame-Options`, `Permissions-Policy`). Deploy `dist/` to Cloudflare Pages or Netlify free tier so `public/_headers` enforces strict CSP on `/*` (no `'unsafe-eval'`, no `'unsafe-inline'` in `script-src`) while isolating `/sandboxes/python-sandbox.html` and `/sandboxes/java-sandbox.html` with their own scoped headers.
5. **Production-Equivalent CDN & Browser Acceptance Commands:**
   - Re-run live-CDN 5-language browser acceptance on Chrome & Edge:
     ```powershell
     powershell -ExecutionPolicy Bypass -File scripts/verify-runtime-browser.ps1 -Browser chrome
     powershell -ExecutionPolicy Bypass -File scripts/verify-runtime-browser.ps1 -Browser edge -Port 5180
     ```
