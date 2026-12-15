# AlgoLens P07.3 — Authentication, Developer Studio & Full-Screen Web Correction Report

**Project:** AlgoLens `v5.0.0`
**Branch:** `feature/production-final-p06-p10`
**External Pre-Change Backup:** `C:\Users\a2301\AlgoLens-backup-pre-p07-3`

---

## 1. Missing "Create New Account" Option — Root Cause & Fix

- **Root Cause**:
  - In [authConfig.js](file:///c:/Users/a2301/Desktop/AlgoLens/src/auth/authConfig.js), `signupEnabled` evaluates `configured && import.meta.env?.VITE_AUTH_SIGNUP_ENABLED === 'true'`.
  - Because `VITE_AUTH_SIGNUP_ENABLED` was omitted from `.env.example` and `.env.local` (defaulting to `false`), [LoginPage.jsx](file:///c:/Users/a2301/Desktop/AlgoLens/src/pages/LoginPage.jsx) replaced the registration link with plain muted text (`"Public registration is currently restricted."`) without a clear registration status or link to `/signup`.
- **Correction**:
  - Restored a clearly visible **Create New Account** link on `LoginPage.jsx` when `signupEnabled === true` (preserving `returnTo`, email-only auth, password validation, and OTP verification on [SignupPage.jsx](file:///c:/Users/a2301/Desktop/AlgoLens/src/pages/SignupPage.jsx)).
  - When `signupEnabled === false`, `LoginPage.jsx` now displays an explicit registration availability notice (`"Create New Account: Currently unavailable (restricted by environment policy)."` + `Registration details` link to `/signup`) without bypassing `VITE_AUTH_SIGNUP_ENABLED` or backend Supabase restrictions.
  - Documented `VITE_AUTH_SIGNUP_ENABLED=false` in [.env.example](file:///c:/Users/a2301/Desktop/AlgoLens/.env.example).

## 2. Collapsed Sidebar Account Overlap — Root Cause & Fix

- **Root Cause**: In [Sidebar.jsx](file:///c:/Users/a2301/Desktop/AlgoLens/src/components/layout/Sidebar.jsx), the collapse/expand button and `<UserAvatar />` profile link shared the same horizontal row inside the bottom footer (`56 px` wide when collapsed), causing overlap.
- **Fix**:
  - Moved the collapse/expand toggle to a **dedicated top header row** inside the sidebar.
  - Kept the account avatar (`Open Profile`) and `Sign out` button in separate, dedicated vertical rows in `sidebar-account-footer`.
  - Updated all collapsed-state classes to use `effectiveCollapsed` (`forceCollapsed || collapsed`), preserving automatic Developer Studio collapse and previous-state restoration.

## 3. Isolated Python Execution Runtime

- **Runtime & Licensing**: Pinned **Pyodide v0.27.4** (`Python 3.12.7` WebAssembly, MPL-2.0 license) via [pythonSandboxClient.js](file:///c:/Users/a2301/Desktop/AlgoLens/src/codestudio/pythonSandboxClient.js).
- **Isolation Architecture**:
  - Runs inside a hidden **opaque-origin sandboxed `<iframe>`** (`sandbox="allow-scripts"`, no `allow-same-origin`).
  - Strict `srcdoc` CSP: `default-src 'none'; script-src 'unsafe-inline' 'wasm-unsafe-eval' https://cdn.jsdelivr.net/pyodide/v0.27.4/; connect-src https://cdn.jsdelivr.net/pyodide/v0.27.4/;`.
  - Cannot access parent DOM, Supabase auth sessions, cookies, `localStorage`, `sessionStorage`, or `indexedDB`.
  - Locks down `window.fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource`, and `navigator.sendBeacon` immediately after Pyodide initializes.
  - Resets the isolated Python namespace between runs, sets `sys.setrecursionlimit(64)`, bounds source/input/output sizes, and destroys the `<iframe>` on external timeout (`5,000 ms`) or user cancellation (`Stop`).
- **Lazy Loading & Bundle Impact**:
  - Zero Pyodide assets are bundled into the initial JS or Developer Studio route chunks; Pyodide loads only when Python execution is explicitly requested.
  - Cold-start download/initialization is tracked separately (`initDurationMs`) from actual Python execution time (`durationMs`), and the full-screen web overlay is not triggered until initialization completes.
- **Language Selector & Honest Debugging** ([languageSupport.js](file:///c:/Users/a2301/Desktop/AlgoLens/src/codestudio/languageSupport.js), [StudioBottomPanel.jsx](file:///c:/Users/a2301/Desktop/AlgoLens/src/components/codestudio/StudioBottomPanel.jsx)):
  - Updated selector labels: `Educational JavaScript — Executable`, `Python — Executable`, `C99 — Editing Only`, `C++17 — Editing Only`, `Java 17 — Editing Only`.
  - Disabled JS-only time-travel controls for Python with a clear explanation; wired `Submit` to `PYTHON_EXAMPLE_SUITES` when attached.

## 4. Full-Screen Portal Web Transition

- **Portal & Geometry** ([WebTransitionOverlay.jsx](file:///c:/Users/a2301/Desktop/AlgoLens/src/codestudio/mascot/WebTransitionOverlay.jsx)):
  - Rendered via `createPortal(..., document.body)` with `position: fixed; inset: 0; z-[60]; pointer-events: none; aria-hidden="true"`, preventing clipping by `overflow-hidden` editor panels.
  - **Stage 1 (Wrist Shot)**: Primary silver-white strand fires from `wristRef.current.getBoundingClientRect()` to the central viewport impact point (`50%` width, `46%` height).
  - **Stage 2–4 (Impact & Full-Screen Expansion)**: Computes `maxR` as the maximum Euclidean distance from the impact point to all four viewport corners and draws 16 radial strands + 6 scalloped concentric web rings over a subtle translucent dark backdrop (`bg-[#0A1C35]/45`).
  - **Stage 5 (Result Reveal)**: Dissolves cleanly on execution completion/error/cancellation and returns WebByte to `HangingIdle`.

## 5. Verification, Bundle Budgets & Remaining Limitations

- **Automated Tests (`npm run test:coverage`)**: **68 / 68** test files passed (**1,008 / 1,008** tests passed, including [p073Corrections.test.jsx](file:///c:/Users/a2301/Desktop/AlgoLens/src/tests/p073Corrections.test.jsx)). Coverage: **81.07%** Statements, **71.17%** Branches, **77.74%** Functions, **82.33%** Lines.
- **WASM Tests (`npm run test:wasm`)**: **2 / 2** test files passed (**11 / 11** tests).
- **Lint (`npm run lint`)**: **0** errors, **0** warnings.
- **Bundle Budgets (`npm run check:budgets`)**:
  - Main Entry JS: **117.69 KiB** raw / **30.60 KiB** gzip (budget: 220 KiB raw) — **PASS**.
  - Initial JS Total: **298.41 KiB** raw / **90.17 KiB** gzip (budget: 400 KiB raw / 110 KiB gzip) — **PASS**.
  - Main CSS: **113.21 KiB** raw (**18.55 KiB** gzip).
  - Deferred chunks (`monaco`, `supabase`, `vendor`) isolated (`forbiddenInitialChunks: []`).
- **Security (`npm audit` & `npm audit --omit=dev`)**: **0 vulnerabilities**.
- **Git Hygiene (`git diff --check`)**: Clean.
- **Remaining Limitations**:
  - Pyodide `0.27.4` runtime assets load on demand from the pinned jsDelivr CDN (`https://cdn.jsdelivr.net/pyodide/v0.27.4/full/`); offline Python execution requires those assets to be cached or locally mirrored.
  - Real-browser visual capture of authenticated `/code-studio` remains pending authorized test-account sign-in in the browser pane.
