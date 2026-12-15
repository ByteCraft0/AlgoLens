# P08 — Comprehensive Production Audit Report

## 1. Audit Scope

Full source-level and runtime audit across curriculum integrity, educational correctness, P03 hardware intelligence, P05 systems laboratories, authentication/authorization, Supabase RLS, frontend security, credentials, performance budgets, accessibility, and React test synchronization.

## 2. Confirmed Defects & Resolutions

| ID | Severity | Component | Root Cause | Resolution | Verification |
| --- | --- | --- | --- | --- | --- |
| AUD-01 | High | `src/tests/navigation.test.jsx` | `getByTestId('insertion-temp-storage')` ran synchronously before lazy-loaded `ArrayVisualizer` resolved its `Suspense` boundary. | Updated to `await screen.findByTestId('insertion-temp-storage')` matching `merge-subarray-bar` pattern. | `navigation.test.jsx` 14/14 PASS |
| AUD-02 | Medium | `src/tests/p04P05UiAndRoutes.test.jsx` | `ComplexityQuizSection` and `ChallengeCard` async `loadChallengesForFilter` promises resolved after test assertions completed, emitting React `act(...)` warnings. | Awaited `screen.findByRole` / `screen.findByText` for async challenge resolution. | `p04P05UiAndRoutes.test.jsx` 4/4 PASS, 0 `act` warnings |
| AUD-03 | High | `src/services/storageService.js` | `getAccountScopedStorageKey` was not exported while `scopedKey` remained private, causing P06/P07 storage modules to fall back silently. | Exported `getAccountScopedStorageKey(baseKey)` wrapping `scopedKey(baseKey)`. | `p06RaceAndStress.test.js` & `p07CodeStudio.test.js` PASS |
| AUD-04 | Low | `src/experiment/experimentExport.js` | Formula-prefixed cells containing quotes (`=CMD("calc")`) are RFC 4180 quoted after prefixing `'`. | Verified CSV quoting + `'` prefix neutralizes formula injection. | `p06RaceAndStress.test.js` PASS |
| AUD-05 | High | `src/codestudio/projectStorage.js`, `CodeStudioPage.jsx` | `writeProjectsRaw()` silently swallowed `QuotaExceededError` while `CodeStudioPage` unconditionally displayed `Saved locally`. | Added `saveProjectWithStatus()` returning `{ ok, error }` and updated UI save status + corrupted JSON backup (`::corrupted_backup`). | `p074HybridExecutionAndLoading.test.jsx` PASS |
| AUD-06 | Medium | `src/pages/CodeStudioPage.jsx`, `LoginPage.jsx` | Native `<select>` language dropdown conflicted with dark theme; LoginPage exposed internal `restricted by environment policy` wording. | Replaced with keyboard-accessible `LanguageCapabilitySelect` combobox/listbox; updated registration copy and OTP resend error handling. | `p074HybridExecutionAndLoading.test.jsx` & `p073Corrections.test.jsx` PASS |
| AUD-07 | High | `src/codestudio/pythonSandboxClient.js` | Pyodide sandbox needed explicit package-installation lockdown in addition to CSP and network lockdown. | Blocked `pyodide.loadPackage` and `pyodide.loadPackagesFromImports` post-boot; added `resetOnAccountChange()` in `executionController.js`. | `p073Corrections.test.jsx` & `p074HybridExecutionAndLoading.test.jsx` PASS |

## 3. Remaining Known Limitations

- **Main CSS Raw Size**: `113.41 KiB` raw (`18.58 KiB` gzip) vs `85 KiB` raw target, driven by dual-theme (`dark` + `light:` custom variant) Tailwind utilities. Core JS budgets pass (`122.30 KiB` main entry, `303.02 KiB` initial JS raw / `91.77 KiB` gzip).
- **Remote Compilation (C99, C++17, Java 17)**: `src/execution/adapters/remoteCompilerAdapter.js` and `supabase/functions/execute-code/` are implemented and unit-tested with mocks, but live execution remains disabled (`Remote execution unavailable — configuration required`) pending Gate C provider authorization and secret configuration.
- **Live Supabase Deletion, Avatar Gate & Public Registration**: `supabase/migrations/20261209000001..000003.sql` and `VITE_AUTH_SIGNUP_ENABLED=false` are verified by static inspection and unit tests; live verification requires owner-approved Gate C deployment.
