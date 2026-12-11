# Production Deployment Guide

## 1. Environment Separation

| Environment | `VITE_BASE_PATH` | Public Vars | Secret Vars (Server-Only) |
| --- | --- | --- | --- |
| Local Dev | `./` | `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` in `.env.local` (gitignored) | Never in `VITE_*` |
| CI Test | `./` | Mocked / absent (tests run fail-closed & env-independent) | None |
| GitHub Pages Prod | `/AlgoLens/` | GitHub Actions `vars.VITE_SUPABASE_URL`, `vars.VITE_SUPABASE_ANON_KEY` | Supabase Edge Function secrets only |

## 2. Subpath Build Verification

```bash
VITE_BASE_PATH=/AlgoLens/ npm run build
npm run check:budgets
```

## 3. Post-Deployment Smoke Test Plan

After authorized Gate C deployment:
1. Open `https://bytecraft0.github.io/AlgoLens/`.
2. Verify login, OTP, password recovery, and fail-closed redirect on unauthenticated `#/dashboard` or `#/race`.
3. Verify `#/algorithms`, `#/practice`, `#/labs`, `#/race`, `#/stress-test`, and `#/code-studio` load without console or asset 404 errors.
4. Verify mobile layout (`390x844`) has no page-wide horizontal overflow.
