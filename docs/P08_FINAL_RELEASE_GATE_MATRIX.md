# Current release gate status

Initial production deployment: December 15, 2026.

- Website: https://algolens-ezc.pages.dev
- Host: Cloudflare Pages
- Source: main, commit 09d070e25ad4b8bd0304ed187818e2c1925779f1
- PR #22 merged; six hosted CI checks passed.
- Post-merge CI workflow #59 passed.
- Previous local baseline: 4,089 tests across 197 suites.
- CI correction verification: 105/105 tests.
- Native verification: 5,481 cases.
- Production HTTP header checks: 5/5 passed.
- Edge Function CORS checks: 3/3 passed.
- Live functional acceptance: 21/21 owner-confirmed.
- Automatic production and preview deployments disabled, owner-confirmed.
- Public registration and phone authentication remain disabled.
- Hosted Java execution remains restricted.

Final hosted coverage, backend source equivalence, public email capacity, explicit final Site URL confirmation and independent privacy/licensing verification remain outstanding. Rollback and backup restoration have not been rehearsed.

No official GitHub v5.0.0 release or tag has been published.

---

## Historical record (superseded where inconsistent)

# AlgoLens P08 Final Release Gate Matrix

Updated 2026-12-15. See [current candidate evidence](FINAL_RELEASE_CANDIDATE_EVIDENCE.md).

| Gate | Status | Remaining scope |
|---|---|---|
| Credentials | PARTIAL | Text pattern scan clear; final staged/history/dist review, binary provenance and screenshot inspection |
| Authentication | OWNER REPORTED PASS | Local live email flows, isolation and sync; actual deployed redirects and email capacity pending |
| Registration | CLOSED | Local flag false; server closure owner reported; production build and server policy must remain closed |
| Privacy | PENDING APPROVAL | Monitored contact, controller identity, eligibility, retention, rights and provider disclosure review |
| Isolated Supabase | HISTORICAL PASS | Run 69701dbbe616c6ea4350f93b412ee50d; RLS, storage, disposable deletion and cleanup |
| Existing database | HISTORICAL PASS | Transactional migrations and independent count/privilege checks; no rerun authorized |
| Existing Edge Function | PARTIAL | Prior non-destructive 4/4 checks; actual host CORS and deployed equivalence pending |
| Local runtime | PASS | Chrome and Edge 46/46 combined; Java public restriction must be verified on host |
| Native and WASM | NATIVE PASS / WASM PRIOR PASS | 5,481 cases, five libraries and packaging; strict WASM rerun in hosted CI |
| Dependencies | LOCAL PASS | Batch 4 audits clean; final clean-install CI pending |
| Automated tests | LOCAL PASS | 4,089/4,089 across 197 suites; accepted coverage shortfall and React act warnings |
| Performance | LOCAL PASS | Enforced budgets passed; original CSS aspiration, field INP and long-duration evidence outstanding |
| Production hosting | PENDING | Header-capable root host preferred; legacy GitHub Pages deploy disabled; live headers/redirects/runtime checks pending |
| Publication | PENDING | Final review, authorization, feature push, PR, CI, merge, deployment and official release |

This matrix is not public-launch authorization.

---

## Historical snapshot (superseded where inconsistent)

The following original text is retained for traceability. The current section above controls release status.

# AlgoLens P08 Final Release Gate Matrix

Updated for **P08.18**. Verification scope is explicitly distinguished across: **Local Static Inspection**, **Mocked Regression Tests**, **Real-Browser Acceptance**, **Live Backend Verification**, and **Production-Host Acceptance**.

| Gate | Requirement | Status | Verification Scope & Evidence |
| :--- | :--- | :--- | :--- |
| Secret & Credential Protection | No exposed API keys, private keys, service-role secrets, or `.env.local` in Git/dist | **VERIFIED PASS** | Local static inspection + `dist/` build scan clean; `.gitignore` covers `*.local`, `.env`, `.env.*`; `authConfig.js` reads `VITE_*` client keys only. |
| Authentication Security | Email-only auth, fail-closed routes, safe redirects, logout cleanup | **PARTIALLY VERIFIED** | Mocked regression tests (`21/21` in `p011Authentication.test.jsx`) passed; live Supabase Auth email/OTP/recovery flows require owner live-project verification. |
| Public Registration Gate | Frontend signup switch (`VITE_AUTH_SIGNUP_ENABLED`) + server-side Supabase Auth signup policy | **PARTIALLY VERIFIED** | Client fail-closed gate verified in mocked tests (`VITE_AUTH_SIGNUP_ENABLED === 'true'` required); authoritative server-side Auth API registration disabling requires owner Supabase Dashboard configuration. |
| Account Deletion Concurrency & Security | Recent-auth, session check, single-use challenge, atomic claim, 60s operation lease renewal & stale-op rejection, idempotent 404 delete | **PARTIALLY VERIFIED** | Mocked regression tests (`11/11` in `p011SecurityHardening.test.jsx` including lease-loss rejection and idempotent 404 handling in `handler.ts`) passed; actual PostgreSQL transaction & live Edge Function execution unverified until isolated Supabase test run. |
| Live Supabase RLS & Deletion Acceptance | Executed against an isolated disposable Supabase test project | **BLOCKED** | No isolated disposable Supabase test project/credentials provided; live production project intentionally untouched. |
| JavaScript Subset Execution (`js-ast`) | Isolated worker AST interpreter with step/recursion/collection/output bounds | **VERIFIED PASS** | Mocked/unit tests (`p07CodeStudio.test.js`) + Real-browser acceptance (`Chrome/158`, `23/23` checks) passed. |
| C99 & C++17 Execution (`clang-wasi`) | Verified YoWASP distribution, transformed digest (`2dea9e62...`), C99 `-std=c99 -pedantic` usability & separate warning UI, WASI imports, 64 MiB linear memory | **VERIFIED PASS** | Live CDN verification (6/6 assets HTTP 200 & SHA-256) + `p0818ClosureRegression.test.jsx` + Real-browser acceptance (`Chrome/158`, stdin/multi-file C99 & C++17) passed. |
| Python Execution (`python-pyodide`) | 4-asset SHA-256 verification, isolated `/sandboxes/python-sandbox.html` (`sandbox="allow-scripts"`, no `unsafe-inline`/`unsafe-eval`), `jsglobals` frozen-null, 128 MiB `WebAssembly.Memory` ceiling | **VERIFIED PASS** | Live CDN verification (4/4 assets) + `p0817RuntimeSecurity.test.js` + `p0818ClosureRegression.test.jsx` + Real-browser acceptance (`Chrome/158`, `23/23` checks) + `dist/` CSP check passed. |
| Java Execution (`java-teavm`) | 5-asset SHA-256 + pinned transformed TeaVM runtime digest (`69b7d52c...`), isolated `/sandboxes/java-sandbox.html` (`sandbox="allow-scripts"`), `org.teavm.jso` source/import rejection, safe `createFunction1`, 64 MiB `env.memory` (WasmGC object heap unbounded, documented) | **VERIFIED PASS** | Live CDN verification (5/5 assets) + `p0817RuntimeSecurity.test.js` + `p0818ClosureRegression.test.jsx` + Real-browser acceptance (`Chrome/158`, `23/23` checks) + `dist/` CSP check passed. |
| Canonical Algorithms & Native Parity | 184 algorithms, 920 implementations, 5 standalone libraries, 5,481+ cases | **VERIFIED PASS** | Reused P08 native verification baseline (no native C/C++ source files modified in P08.18). |
| Strict WebAssembly Pilots | 10 WASM pilots compiled with Emscripten + native parity | **VERIFIED PASS** | Fresh `npm run test:wasm:strict` passed (`34` cases, `ABI=0x10500`, `12/12` Vitest tests). |
| Dependency & Supply Chain | `npm audit` & `npm audit --omit=dev` clean; ESLint clean | **VERIFIED PASS** | `npm run lint` (0 errors, 0 warnings); `npm audit` (0 vulnerabilities from P08.17 baseline, no dependencies changed in P08.18). |
| Performance & Bundle Budgets | Core JS <= 220 KB, Initial JS <= 400 KB / 110 KB gz; CSS 85 KB raw target | **VERIFIED PASS** (JS) / **TARGET NOT MET** (CSS raw target) | Fresh `npm run build && npm run check:budgets`: Core JS `133.85 KB`, Initial JS `314.57 KB` (`95.02 KB` gz) PASS; Main CSS `114.53 KB` raw (`18.78 KB` gz) exceeds `85 KB` raw target due to dual-theme Tailwind utilities. |
| Full Automated Test Suite | Vitest regression suite | **VERIFIED PASS** | Fresh `npx vitest run`: `82/82` files, `1,108/1,108` tests passed. |
| Production-Host Security Headers | HTTP `CSP`, `X-Frame-Options`, `Permissions-Policy` on deployed origin | **IMPLEMENTED & LOCALLY VERIFIED** | `public/_headers` + isolated `/sandboxes/{python,java}-sandbox.html` verified on `dist/` in Chrome `158` (`0` CSP violations); GitHub Pages does not support custom HTTP response headers; not deployed. |
