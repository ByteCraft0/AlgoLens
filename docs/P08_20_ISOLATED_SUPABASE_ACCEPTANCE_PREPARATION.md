# P08.20 isolated Supabase acceptance preparation

**Local preparation complete. Hosted acceptance pending.** The only authorized target is ByteCraft0's Free project `algolens-security-test` (`mtvefrxhwlmtowrhqsuh`). Run the hosted steps below only during the owner's later acceptance session. `algolens-dev` (`qzbgpjqaervfmhuvgdgc`) is protected.

Prepared against the current working files of AlgoLens 5.0.0 on `feature/production-final-p06-p10`, HEAD `893a068575e9cf0c11f993006a0b17c8824c9900`. The external pre-edit ZIP contains 2,081 tracked and non-ignored working files, including uncommitted sources. Local credentials, Git internals and regenerable dependencies were excluded. The archive passed its CRC check.

- Backup location: `C:\Users\a2301\Desktop\AlgoLens-backups\P08.20-pre-edit-20261213-042302.zip`
- SHA-256: `ecf052b4800440be549068a0b25fe4bf83777e04c058b9f154bf481583e4def8`

## Database evidence and migration

The owner applied the three December 9 migrations and inspected all six tables. Each had RLS enabled and forced. The private `avatars` bucket allowed PNG, JPEG and WebP with a 2,097,152-byte limit. After manually correcting the table grants, the owner observed 11 grantee/table pairs, each with exactly DELETE, INSERT, SELECT and UPDATE.

The December 13 migration reproduces those direct grants in one transaction. It revokes all table privileges on six named tables from PUBLIC, anon, authenticated and service_role. It then grants CRUD on `profiles`, `user_preferences`, `user_algorithm_progress`, `user_saved_algorithms` and `user_learning_activity` to authenticated and service_role. Only service_role among these application roles receives CRUD on `account_deletion_challenges`. Table ownership, role membership, policies, triggers, constraints and data are outside the statements' scope. [Migration SQL](../supabase/migrations/20261213000001_algolens_least_privilege.sql)

During the later owner session, open the isolated project's SQL Editor and confirm the ref in the dashboard address. Run the **single December 13 file** to apply the reproducible correction. The three older files already ran. In the same project, inspect direct grants with the following read-only query. Expect 11 rows, four privileges per row in the order shown above, and `any_grant_option = false`.

```sql
select table_name, grantee, string_agg(privilege_type, ', ' order by privilege_type) as privileges,
       bool_or(is_grantable = 'YES') as any_grant_option
from information_schema.table_privileges
where table_schema = 'public'
  and table_name in ('profiles', 'user_preferences', 'user_algorithm_progress',
                     'user_saved_algorithms', 'user_learning_activity', 'account_deletion_challenges')
  and grantee in ('PUBLIC', 'anon', 'authenticated', 'service_role')
group by table_name, grantee
order by table_name, grantee;
```

**Effective privileges require a separate check.** Run this as the database owner. It checks each runtime role's effective table access, including inherited rights and PUBLIC, against the expected matrix. The server supplies its own set of table privilege names. A missing relation raises an error. Expect zero discrepancy rows. If any appear, record the role, relation and privilege and review membership and grants before live acceptance. The migration does not change global roles. [PostgreSQL privilege inquiry functions](https://www.postgresql.org/docs/current/functions-info.html#FUNCTIONS-INFO-ACCESS-TABLE)

```sql
with matrix as (
  select role_name, table_name, privilege_type,
         has_table_privilege(role_name, format('public.%I', table_name), privilege_type) as actual,
         ((role_name = 'service_role' or
            (role_name = 'authenticated' and table_name <> 'account_deletion_challenges'))
          and privilege_type in ('SELECT','INSERT','UPDATE','DELETE')) as expected,
         has_table_privilege(role_name, format('public.%I', table_name),
                             privilege_type || ' WITH GRANT OPTION') as can_delegate
  from unnest(array['anon','authenticated','service_role']) r(role_name)
  cross join unnest(array['profiles','user_preferences','user_algorithm_progress',
                    'user_saved_algorithms','user_learning_activity','account_deletion_challenges']) t(table_name)
  cross join aclexplode(acldefault('r', current_user::regrole)) p
  where p.grantee = current_user::regrole
)
select * from matrix where actual <> expected or can_delegate
order by role_name, table_name, privilege_type;
```

The handler also relies on the December 9 active-session RPC and a partial unique index. In the same SQL Editor, confirm the RPC resolves and the definition shows a **unique** index on `(user_id)` with predicate `deletion_started_at IS NOT NULL`. The working tree already contained edits to the third migration at the start of P08.20. A matching filename alone cannot establish which definition was applied.

```sql
select to_regprocedure('public.algolens_verify_active_session(uuid,text)') as session_rpc,
       pg_get_indexdef(to_regclass('public.uq_account_deletion_one_active_claim')) as claim_index;
```

## Deploy the existing function in the isolated dashboard

1. Open **Edge Functions** in the project named above. The repository entry point is `supabase/functions/delete-account/index.ts`. It imports Supabase JS 2.120.0 from esm.sh and `./handler.ts`. The handler imports `./security.ts`. These three sibling files form the complete local source. Use the current working files so the P08.18 lease changes are included. [Isolated project Edge Functions](https://supabase.com/dashboard/project/mtvefrxhwlmtowrhqsuh/functions)
2. Under **Secrets**, set `ALLOWED_ORIGINS` to the exact isolated browser origin if a browser will call the function. For a local Vite client running on port 5173, use `http://localhost:5173`. Multiple origins are comma-separated. Missing or wholly invalid values fall back to the handler's built-in GitHub Pages and localhost origins. The Node verifier sends no Origin header and the handler allows that request through to authentication. Hosted `SUPABASE_URL`, `SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` must be available for this project's function. These are the built-in legacy key names read by the existing source. Missing values produce 503. [Supabase function environment variables](https://supabase.com/docs/guides/functions/secrets)
3. Choose **Deploy a new function → Via Editor** and name it `delete-account`. Replace the starter `index.ts` with the local entry point and drag `handler.ts` and `security.ts` into the editor's file panel. If updating an existing isolated function, open its **Code** tab and replace all three with the local versions. Verify the three filenames at the same level, the entry point and the import paths before choosing **Deploy function** or **Deploy updates**. This procedure requires only the dashboard. [Dashboard deployment guide](https://supabase.com/docs/guides/functions/quickstart-dashboard) · [Supabase multi-file editor support](https://supabase.com/changelog/40083-dashboard-updates-201025-031125)
4. In the deployed function's details, confirm **Verify JWT** is enabled. This checkout has no `supabase/config.toml` override. The handler also calls `auth.getUser(jwt)`, verifies the subject and recent authentication claims, then checks the caller's user/session pair through the service-role RPC before a privileged action. A gateway 401 can occur before handler execution. A valid signed-in challenge issuance must return 200 in the verifier. If valid calls are rejected, inspect this project's signing configuration and deployment logs before proceeding. [Supabase authorization headers and JWT verification](https://supabase.com/docs/guides/functions/auth-headers)

If the editor cannot preserve all three files, the following fallback uses an already authorized CLI and server-side bundling. From the repository root, inspect `supabase functions deploy --help` and use **one** form matching the explicit target option in that installation. No project link, Docker, or global installation is required by the dashboard route. [Supabase CLI deploy flags](https://supabase.com/docs/reference/cli/supabase-functions-deploy)

```powershell
# CLI versions with --remote
supabase functions deploy delete-account --remote=mtvefrxhwlmtowrhqsuh --use-api
# CLI versions with --project-ref
supabase functions deploy delete-account --project-ref mtvefrxhwlmtowrhqsuh --use-api
```

## Owner-run verifier

The entry point is `scripts/verify-supabase-rls.mjs`. It reads only test-scoped URL and key variables from its process. The URL must literally equal `https://mtvefrxhwlmtowrhqsuh.supabase.co` with at most one trailing slash. Userinfo, ports (including explicit 443), paths, dot segments, query strings and fragments fail. The reference is mandatory and pinned. Requests reject redirects. Either `NODE_ENV=production` or `ALGOLENS_ENV=production` aborts before client creation.

The verifier requires `ALGOLENS_ALLOW_DESTRUCTIVE_RLS_TEST=true` **and** either the explicit confirmation flag below or `ALGOLENS_TEST_ENV=isolated`. Missing URL or keys produce PENDING. With `--require-live`, PENDING exits nonzero. Neither PENDING nor an abort supplies acceptance evidence.

After the database and deployment checks, open a **fresh PowerShell 7 session**. Use the isolated project's public anon (or publishable) key and its server-side service-role key at the two masked prompts. The command history contains only variable names. The keys exist as plaintext process environment values while Node runs. Keep the shell private and use direct Node invocation without an environment file, debug tracing, or a transcript.

```powershell
Set-Location -LiteralPath 'C:\Users\a2301\Desktop\AlgoLens'
try {
  $env:SUPABASE_TEST_PROJECT_REF = 'mtvefrxhwlmtowrhqsuh'
  $env:SUPABASE_TEST_URL = 'https://mtvefrxhwlmtowrhqsuh.supabase.co'
  $env:ALGOLENS_ALLOW_DESTRUCTIVE_RLS_TEST = 'true'
  $env:SUPABASE_TEST_ANON_KEY = Read-Host 'Isolated project anon or publishable key' -MaskInput
  $env:SUPABASE_TEST_SERVICE_ROLE_KEY = Read-Host 'Isolated project service-role key' -MaskInput
  node scripts/verify-supabase-rls.mjs --require-live --confirm-isolated-test-project
  if ($LASTEXITCODE -ne 0) { throw "Isolated verifier exited $LASTEXITCODE" }
} finally {
  foreach ($name in 'SUPABASE_TEST_ANON_KEY','SUPABASE_TEST_SERVICE_ROLE_KEY',
                    'SUPABASE_TEST_PROJECT_REF','SUPABASE_TEST_URL','ALGOLENS_ALLOW_DESTRUCTIVE_RLS_TEST') {
    Remove-Item -LiteralPath "Env:\$name" -ErrorAction SilentlyContinue
  }
}
```

Close the shell afterward and clear the clipboard and any clipboard history entry if a key was copied. Keep the exit status, run ID and final verification outcome. If the process is interrupted, use the printed run ID to locate the exact `algolens.rls.a.<runID>@example.invalid` and `algolens.rls.b.<runID>@example.invalid` identities in the isolated dashboard. Identify their UUIDs, inspect only their avatar paths bearing that nonce and remove remaining run fixtures before deleting those disposable identities. A rerun generates new identities and cannot certify cleanup of a previous run.

## What acceptance measures

| Area | Hosted verifier | Local evidence and limits |
| --- | --- | --- |
| Database authorization | Anonymous access on six tables, authenticated denial on challenges, owner CRUD and cross-user checks on five tables. Successful sign-ins verify both disposable identities. | A denied SQL operation requires PostgREST HTTP 401/403 **and** PostgreSQL `42501`. Missing relations, invalid JWTs, constraint violations and transport errors fail. Filtered reads and mutations must return an error-free empty array. |
| Avatar isolation | The owner uploads, lists, updates, downloads and removes valid PNG fixtures. Cross-user and anonymous probes use the same bucket. Owner byte checks bracket the probes against the primary avatar. | For a known private object, Storage can conceal access with an object-specific not-found response. The verifier accepts this on download and overwrite probes with a proven existing target. It rejects generic 400/404 errors, missing buckets, bad MIME types and invalid credentials. [Storage error codes](https://supabase.com/docs/guides/storage/debugging/error-codes) |
| Deletion authentication and ownership | Missing/invalid auth, wrong confirmation, absent challenge, cross-account and cross-session presentation, expiry, revoked secondary session, superseded challenge, and a concurrent pair for one valid challenge. Exactly one deletion must succeed. | The expiry fixture updates both timestamps on the unconsumed row matched by the test user's UUID and the SHA-256 hash of the issued token. It requires one returned ID. Both timestamps are in the past and creation precedes expiry. |
| Lease and recovery | The concurrent pair observes a winner and a rejected caller. The timing of the losing request can vary across gateway, Auth and database operations. | The handler tests control the clock and inject storage/Auth failures to cover 60-second lease ownership, stale-operation rejection, bounded retry, consumed-token replay, and idempotent Auth user-not-found handling. Lease renewals check the claimed row and previous timestamps before cleanup and before Auth deletion. An external Storage or Auth request can outlive a lease. Those external effects and the database update do not share a transaction. |
| Cascade and cleanup | Admin reads must confirm A's Auth absence, zero rows in each of six tables, and disappearance of A's root and nested avatars. B's Auth identity, five application records and avatar bytes must survive until teardown. | Teardown uses only the users and object paths tracked in that run. A SQL/list failure, null list, unexpected Auth response or unrelated download error fails verification. PASS is emitted only after independent cleanup checks. |

The handler's idempotent Auth path accepts any delete-user 404 or an error message matching “user not found.” Its existing mock covers the intended user-not-found case. The live verifier independently requires an Admin API user-specific 404 and checks the cascade and avatar state before accepting deletion.

## Local results and remaining gates

- **38/38 tests passed across three files** covering verifier safeguards, denial and cleanup classification, the scoped expiry fixture, and the existing deletion handler, lease and recovery scenarios.
- Two credential-free invocations of the actual Node entry point in a clean environment returned PENDING. The default invocation exited 0 and `--require-live` exited 1.
- Both verifier modules passed Node syntax checks. Targeted ESLint passed with zero warnings. `git diff --check` passed. A comparison with the pre-edit archive found changes only in the verifier, its tests and the relevant documentation, plus the three new P08.20 files.
- All three read-only SQL queries above ran on the local PostgreSQL fixture. The effective-access query returned zero rows for the intended grants and identified the exact role, table and privilege after an inherited grant was introduced.
- The new migration was applied twice to a disposable in-memory PostgreSQL fixture using PGlite 0.3.14, with initially excessive grants on all six tables. Each pass produced the 11 expected CRUD groups and retained six seeded rows, policies and forced-RLS settings. A separately inherited REFERENCES grant remained detectable. The test runtime was installed in TEMP only.
- The owner's earlier baseline was 1,108/1,108 Vitest tests across 82 files and 23/23 runtime checks in each of Chrome and Edge. Those are prior results. This cycle ran targeted backend checks.

To reproduce the local code checks with the repository's installed dependencies:

```powershell
node node_modules/vitest/vitest.mjs run src/tests/p0820SupabaseVerifier.test.js src/tests/p011SecurityHardening.test.jsx src/tests/p011SyncAndSecurity.test.jsx
node --check scripts/rlsVerifierHelpers.mjs
node --check scripts/verify-supabase-rls.mjs
node node_modules/eslint/bin/eslint.js --max-warnings 0 scripts/rlsVerifierHelpers.mjs scripts/verify-supabase-rls.mjs src/tests/p0820SupabaseVerifier.test.js src/tests/p011SecurityHardening.test.jsx
git diff --check
```

**Pending hosted evidence** includes the owner's effective-privilege and index checks, deployment of the current three-file function with its isolated settings, and an owner-run PASS including cleanup. This cycle made no cloud requests to either project, applied no cloud migrations and performed no deployments.
