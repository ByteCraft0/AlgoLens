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
