-- =============================================================================
-- AlgoLens P01.1 — Short-Lived Single-Use Account Deletion Authorization
-- =============================================================================
-- Security guarantees:
-- - Stores only SHA-256 hashes of server-issued 256-bit deletion challenges.
-- - Bound strictly to both user_id and session_id from the verified JWT.
-- - Locked down with FORCE ROW LEVEL SECURITY, zero anon/authenticated/public
--   privileges, and explicit least-privilege server (service_role) grants.
-- - Tracks atomic claim/deletion lock (deletion_started_at) and bounded
--   recovery attempts (attempt_count).
-- - Provides a service_role-only session verification RPC over auth.sessions.
-- - Prevents concurrent avatar uploads from leaving orphaned objects once
--   deletion is in progress or the auth user has been deleted.
-- - Cascading foreign key removes rows automatically upon auth user deletion.
-- =============================================================================

create table if not exists public.account_deletion_challenges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  session_id text not null check (char_length(session_id) between 1 and 128),
  token_hash text not null unique check (char_length(token_hash) = 64),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null check (expires_at > created_at),
  consumed_at timestamptz null,
  deletion_started_at timestamptz null,
  attempt_count integer not null default 0 check (attempt_count >= 0)
);

alter table public.account_deletion_challenges
  add column if not exists deletion_started_at timestamptz null;

alter table public.account_deletion_challenges
  add column if not exists attempt_count integer not null default 0;

create index if not exists idx_account_deletion_challenges_user_session
  on public.account_deletion_challenges (user_id, session_id, expires_at desc);

create index if not exists idx_account_deletion_challenges_user_created
  on public.account_deletion_challenges (user_id, created_at desc);

-- Enforce one active destructive deletion claim per account, including claims
-- made concurrently against different challenge rows. A preflight SELECT in
-- the Edge Function is useful for a friendly response but cannot provide this
-- cross-request serialization by itself.
create unique index if not exists uq_account_deletion_one_active_claim
  on public.account_deletion_challenges (user_id)
  where deletion_started_at is not null;

alter table public.account_deletion_challenges enable row level security;
alter table public.account_deletion_challenges force row level security;

revoke all on public.account_deletion_challenges from anon;
revoke all on public.account_deletion_challenges from public;
revoke all on public.account_deletion_challenges from authenticated;
grant select, insert, update, delete on public.account_deletion_challenges to service_role;

-- -----------------------------------------------------------------------------
-- Server-only active session check (verifies auth.sessions directly beyond JWT)
-- -----------------------------------------------------------------------------
create or replace function public.algolens_verify_active_session(
  p_user_id uuid,
  p_session_id text
)
returns boolean
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_session_uuid uuid;
begin
  if p_user_id is null or p_session_id is null or char_length(trim(p_session_id)) = 0 then
    return false;
  end if;

  begin
    v_session_uuid := trim(p_session_id)::uuid;
  exception when invalid_text_representation then
    return false;
  end;

  return exists (
    select 1
    from auth.sessions s
    where s.id = v_session_uuid
      and s.user_id = p_user_id
      and (s.not_after is null or s.not_after > now())
  );
end;
$$;

revoke all on function public.algolens_verify_active_session(uuid, text) from public;
revoke all on function public.algolens_verify_active_session(uuid, text) from anon;
revoke all on function public.algolens_verify_active_session(uuid, text) from authenticated;
grant execute on function public.algolens_verify_active_session(uuid, text) to service_role;

-- -----------------------------------------------------------------------------
-- Avatar write gate: blocks concurrent uploads while account deletion is active
-- or after the auth user has been deleted
-- -----------------------------------------------------------------------------
create or replace function public.algolens_avatar_write_allowed(p_user_id uuid)
returns boolean
language sql
security definer
set search_path = public, auth
as $$
  select
    p_user_id is not null
    and p_user_id = (select auth.uid())
    and exists (
      select 1
      from auth.users u
      where u.id = p_user_id
        and u.deleted_at is null
    )
    and not exists (
      select 1
      from public.account_deletion_challenges c
      where c.user_id = p_user_id
        and c.deletion_started_at is not null
    );
$$;

revoke all on function public.algolens_avatar_write_allowed(uuid) from public;
revoke all on function public.algolens_avatar_write_allowed(uuid) from anon;
grant execute on function public.algolens_avatar_write_allowed(uuid) to authenticated;

drop policy if exists "avatars_insert_own" on storage.objects;
create policy "avatars_insert_own"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and public.algolens_avatar_write_allowed((select auth.uid()))
  );

drop policy if exists "avatars_update_own" on storage.objects;
create policy "avatars_update_own"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and public.algolens_avatar_write_allowed((select auth.uid()))
  )
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and public.algolens_avatar_write_allowed((select auth.uid()))
  );
