# Production Security Review

## 1. Authentication & Authorization

- **Mandatory Email-Only Auth**: Protected routes fail closed via `ProtectedRoute`; no production guest bypass or SMS/phone auth.
- **Registration Controls**: Public registration remains disabled by default unless explicitly enabled by owner configuration.
- **Redirect Safety**: `returnTo` and auth callback destinations are validated internally.

## 2. Supabase Security & Least Privilege

- `20261209000001_algolens_auth_schema.sql`: Row-level security enforced on user profile, progress, saved algorithms, and preferences.
- `20261209000002_algolens_avatar_storage.sql`: Private `avatars` bucket (`public = false`), 2 MB limit, MIME allowlist (`image/png`, `image/jpeg`, `image/webp` — SVG/HTML excluded), per-user folder RLS (`(storage.foldername(name))[1] = auth.uid()::text`).
- `20261209000003_algolens_deletion_challenges.sql`: `FORCE ROW LEVEL SECURITY`, zero `anon`/`authenticated`/`public` grants, `service_role`-only `algolens_verify_active_session` and `algolens_avatar_write_allowed`.
- **Client Bundle Isolation**: Only `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are used in frontend code; zero `service_role` keys appear in tracked files or `dist/`.

## 3. Code Studio & Experiment Security

- P07 Code Studio runs an allowlisted AST interpreter inside an isolated Web Worker with zero `eval`, `Function`, DOM, network, storage, or prototype access.
- P06 CSV exports neutralize formula injection (`=`, `+`, `-`, `@`, `\t`, `\r`).

## 4. Credential & Dependency Scan

- `.gitignore` excludes `.env` and `.env.*` (except `.env.example`).
- `npm audit --omit=dev`: **0 vulnerabilities**.
