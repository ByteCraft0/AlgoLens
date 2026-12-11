# Rollback and Recovery Guide

## 1. Frontend Rollback (GitHub Pages)

- **Last Known-Good Baseline Commit**: `f3b4477` (P04/P05 merged `main`).
- **Procedure**: Re-run `.github/workflows/deploy-pages.yml` from the last known-good tag/commit, or revert the offending PR on `main` and re-trigger `workflow_dispatch`.
- **Note**: Frontend rollback does **not** reverse Supabase database migrations.

## 2. Backend Migration & Data Safety

- Never execute destructive `DROP TABLE` or `supabase db reset` on production.
- Before applying new migrations, take a Supabase point-in-time or logical backup.
- All user-owned tables (`profiles`, `user_progress`, `saved_algorithms`, `account_deletion_challenges`) preserve user data across frontend rollbacks.
