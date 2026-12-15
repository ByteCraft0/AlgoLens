# AlgoLens P08 Supabase Security Review

## Current P08.21 status (2026-12-13)

The isolated Free project passed live integration verification (run 69701dbbe616c6ea4350f93b412ee50d, exit 0). All six tables, storage isolation, concurrent/cross-session/expired challenge enforcement, deletion of User A, preservation of User B and independent cleanup passed.

The existing application project subsequently received migrations 20261209000003 and 20261213000001 in one transaction. All assertions passed and exit code was 0. Seven before/after counts matched (3 users, 3 profiles, 3 preferences, 3 progress, 31 activity, 0 saved, 1 avatar). Independent inspection confirmed six forced-RLS tables, 11 expected CRUD grant groups, session RPC, avatar write gate and valid unique active-claim index. Counts are not byte-level proof.

The three-file delete-account function was deployed after local archived-source comparison. Legacy JWT verification enabled; localhost CORS configured. Production endpoint results: allowed origin 200, denied origin 403, missing JWT 401, invalid JWT 401. The last two were gateway rejections. Authenticated destructive production tests were not executed; deployed bytes have not been independently compared. General manual app acceptance was owner-confirmed.

Account deletion uses database claims and lease ownership checks before external operations; storage and Auth API side effects are not one atomic transaction. In-flight uploads and lease timing retain residual risk. Historical lock-release description below is not a complete description of the later lease implementation.

Logical database backup and separate avatar copy are private. Archive readability and checksum passed; full restoration was not rehearsed. Do not publish backups or credentials. Public signup is reported closed; final email delivery, redirect and production-origin acceptance remain pending.

---

## Historical snapshot (superseded where inconsistent)

The following original text is retained for traceability. The current section above controls release status.

# AlgoLens P08 Supabase Security Review

## Migrations & Schema Inspected
- `supabase/migrations/20261209000001_algolens_auth_schema.sql`: `profiles`, `user_algorithm_progress`, `user_learning_activity`, `user_preferences`, `user_saved_algorithms` with RLS enabled and owner-scoped `SELECT`/`INSERT`/`UPDATE`/`DELETE` policies (`auth.uid() = id` / `auth.uid() = user_id`).
- `supabase/migrations/20261209000002_algolens_avatar_storage.sql`: Private/owner-scoped `avatars` storage policies.
- `supabase/migrations/20261209000003_algolens_deletion_challenges.sql`: `account_deletion_challenges` table with `FORCE ROW LEVEL SECURITY`, zero `anon`/`public`/`authenticated` grants, `service_role`-only grants, partial unique index `uq_account_deletion_one_active_claim` on `(user_id) where deletion_started_at is not null`, `SECURITY DEFINER` RPC `algolens_verify_active_session` (`set search_path = public, auth`), and `algolens_avatar_write_allowed` (`set search_path = public, auth`).

## Account Deletion Edge Function (`supabase/functions/delete-account/handler.ts`)
- Enforces CORS allowlist (`ALLOWED_ORIGINS`), `Bearer` JWT verification, `algolens_verify_active_session`, recent-auth `amr` timestamp (`<= 900 s`), SHA-256 hashed 256-bit single-use challenge tokens (`5 min` TTL), atomic claim (`deletion_started_at`), bounded recovery (`MAX_CHALLENGE_RECOVERY_ATTEMPTS = 2`), paginated avatar removal before `auth.admin.deleteUser(user.id)`.
- **P08 Fix Applied:** Added `releaseExpiredDeletionLocks(nowIso)` in `handler.ts` so an interrupted deletion whose 5-minute challenge TTL has expired (`expires_at <= nowIso`) clears `deletion_started_at` without clearing `consumed_at`, preventing permanent account deadlock while blocking replay. Verified via new regression test in `src/tests/p011SecurityHardening.test.jsx` (8/8 passed).

## Live verification status

The owner provisioned the isolated test project and confirmed direct grants. Hosted acceptance with `scripts/verify-supabase-rls.mjs` is pending. Use the [P08.20 isolated acceptance runbook](P08_20_ISOLATED_SUPABASE_ACCEPTANCE_PREPARATION.md) for deployment and verification.
