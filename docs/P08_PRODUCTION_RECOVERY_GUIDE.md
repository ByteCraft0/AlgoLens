# AlgoLens P08 Production Recovery Guide

## 1. Source Backups
- Latest durable pre-edit backup: `C:\Users\a2301\DeveloperTools\AlgoLens-Backup-P08_FINAL-20261213-0147` (2,356 files, `_BACKUP_INVENTORY.txt` included, `.env.local` and `node_modules`/`dist`/`.git` excluded).
- Earlier phase backup: `C:\Users\a2301\DeveloperTools\AlgoLens-Backup-P08_12_4-20261213-0120` (2,355 files).

## 2. Environment & Secrets Recovery
- Copy `.env.example` to `.env.local` and populate public `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_PRIVACY_CONTACT`, `VITE_AUTH_SIGNUP_ENABLED=false`.
- Never place `SUPABASE_SERVICE_ROLE_KEY` in `VITE_*` variables; configure it only in Supabase Edge Function secrets.

## 3. Build & Verification Reproducibility
```powershell
npm ci
npm run lint
npx vitest run
npm run build
npm run check:budgets
npm run test:wasm:strict
npm run verify:native
```

## 4. Rollback Procedure
- **Frontend (GitHub Pages):** Re-run `.github/workflows/deploy-pages.yml` from the last known good tag/commit.
- **Runtime Gate Rollback:** Set `executionEnabled: false` in `src/execution/runtimes/runtimeManifest.js` for `clang-wasi` to immediately disable C/C++ execution while preserving source viewing/editing.
- **Database/Edge Function:** Retain prior Supabase backup before applying migrations; `delete-account` Edge Function can be redeployed from prior revision independently.
