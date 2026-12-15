# Current production evidence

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

## Current release-candidate evidence (2026-12-15)

Verified locally on `feature/production-final-p06-p10`, working tree based on `893a068575e9cf0c11f993006a0b17c8824c9900`. These are pre-publication results, not hosted CI or production certification.

| Verification | Recorded result |
|---|---|
| Automated regression | 4,089/4,089 tests, 197/197 suites |
| Coverage | Statements 87.80%; branches 80.09%; functions 84.79%; lines 89.23% |
| Native education | 5,481/5,481 cases; 920 implementations; 184 canonical C hashes |
| Standalone libraries | Five passed; C/C++ Debug and Release; Python wheel and JS tarball isolated consumers passed |
| Browser runtimes | Chrome and Edge 23/23 each, isolated local profiles |
| Local performance | Cold FCP 80 ms, LCP 124 ms, CLS 0; no recorded console/page errors; five viewports without overflow |
| Bundle budgets | Main JS 135.82 KiB; core JS 316.54 KiB raw / 95.68 KiB gzip; CSS 116.27 KiB raw; enforced budgets passed |
| Dependency audits | Zero findings at Batch 4 audit; lint and build passed |
| Credential screening | 2,233 text files, zero candidates; six PNGs and one WASM binary excluded |
| Owner acceptance | General local functionality and live login, OTP, recovery, account isolation and cloud sync reported working; mascot preference restored |

Coverage targets (90% statements, 85% branches, 85% functions, 90% lines) remain maintenance objectives; owner accepted the shortfall. The old 85 KiB CSS aspiration is not an enforced release budget. Runtime Manager React test warnings remain. The local performance harness uses mocked authentication, not field performance or live backend security evidence.

Public signup is closed. Java execution remains local-development only; C/C++ compiler host memory and peak runtime download memory are documented limitations. No production deployment, hosted CI, or official release is claimed. Historical isolated backend deletion and RLS verification passed; deployed function bytes, actual production response headers, public email capacity, privacy/eligibility and third-party redistribution obligations remain unverified or pending. Do not run destructive tests against existing user accounts.
