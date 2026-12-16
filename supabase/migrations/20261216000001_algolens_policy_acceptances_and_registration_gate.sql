-- =============================================================================
-- AlgoLens v5.0.1 — Server-Side Registration Enforcement & Policy Acceptance
-- =============================================================================
-- Security & Privacy Guarantees:
-- - Establishes server-controlled active policy versions (`public.policy_versions`).
-- - Stores versioned, user-bound policy acceptance & 18+ self-attestation records
--   (`public.user_policy_acceptances`) with server-generated `accepted_at` timestamps.
-- - Strictly fail-closed SQL NULL handling (`IS DISTINCT FROM` / `COALESCE`) across
--   all validators, Auth Hooks, triggers, RPCs, and RLS helpers.
-- - Server determines `source` strictly from the actual operation:
--   only `algolens_handle_new_user()` (trusted signup trigger) records `'signup'`;
--   the authenticated RPC records `'existing_account_acknowledgment'` or `'policy_update'`.
-- - Pre-migration existing accounts (`auth.users.created_at < eligibility effective_at`
--   without an `'eligibility_18_plus'` record) are NOT forced to attest 18+ and are
--   NOT automatically classified as adults or assigned fabricated acceptance rows;
--   they remain required to accept current `'terms'` and `'privacy'` policies while
--   existing-account 18+ transition policy remains explicitly flagged as pending.
-- - Adds `AS RESTRICTIVE` INSERT/UPDATE policies on synced user tables so no
--   permissive policy can bypass current policy acceptance or email confirmation,
--   while preserving `SELECT` (JSON export) and `DELETE` / `ON DELETE CASCADE`.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Trusted Server-Controlled Policy Version Registry
-- -----------------------------------------------------------------------------
create table if not exists public.policy_versions (
  policy_type text primary key
    check (policy_type in ('terms', 'privacy', 'eligibility_18_plus')),
  current_version text not null
    check (char_length(trim(current_version)) between 1 and 64),
  effective_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_policy_versions_updated_at on public.policy_versions;
create trigger trg_policy_versions_updated_at
  before update on public.policy_versions
  for each row execute function public.algolens_set_updated_at();

alter table public.policy_versions enable row level security;
alter table public.policy_versions force row level security;

revoke all on table public.policy_versions from public, anon, authenticated, service_role;
grant select on table public.policy_versions to authenticated, service_role;
grant insert, update, delete on table public.policy_versions to service_role;

drop policy if exists "policy_versions_select_authenticated" on public.policy_versions;
create policy "policy_versions_select_authenticated"
  on public.policy_versions for select to authenticated
  using (true);

insert into public.policy_versions (policy_type, current_version)
values
  ('terms', 'v5.0.1-2026-12-16'),
  ('privacy', 'v5.0.1-2026-12-16'),
  ('eligibility_18_plus', 'v5.0.1-18plus-2026-12-16')
on conflict (policy_type) do update
  set current_version = excluded.current_version;

-- -----------------------------------------------------------------------------
-- 2. Authoritative Versioned Policy Acceptance Records
-- -----------------------------------------------------------------------------
create table if not exists public.user_policy_acceptances (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  policy_type text not null
    check (policy_type in ('terms', 'privacy', 'eligibility_18_plus')),
  policy_version text not null
    check (char_length(trim(policy_version)) between 1 and 64),
  accepted_at timestamptz not null default now(),
  source text not null
    check (source in ('signup', 'policy_update', 'existing_account_acknowledgment')),
  constraint uq_user_policy_acceptances unique (user_id, policy_type, policy_version)
);

create index if not exists idx_user_policy_acceptances_user_type_accepted
  on public.user_policy_acceptances (user_id, policy_type, accepted_at desc);

alter table public.user_policy_acceptances enable row level security;
alter table public.user_policy_acceptances force row level security;

-- Authenticated clients may ONLY read their own rows.
-- All writes must pass through server-side triggers or SECURITY DEFINER RPCs
-- that validate policy versions, determine `source` server-side, and set `accepted_at := now()`.
revoke all on table public.user_policy_acceptances from public, anon, authenticated, service_role;
grant select on table public.user_policy_acceptances to authenticated;
grant select, insert, update, delete on table public.user_policy_acceptances to service_role;

drop policy if exists "user_policy_acceptances_select_own" on public.user_policy_acceptances;
create policy "user_policy_acceptances_select_own"
  on public.user_policy_acceptances for select to authenticated
  using ((select auth.uid()) = user_id);

-- -----------------------------------------------------------------------------
-- 3. Strictly Fail-Closed Server-Side Registration Metadata Validator
-- -----------------------------------------------------------------------------
-- Always returns boolean TRUE or FALSE; never returns SQL NULL.
create or replace function public.algolens_validate_registration_metadata(p_meta jsonb)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_terms_version text;
  v_privacy_version text;
  v_eligibility_version text;
begin
  if p_meta is null or jsonb_typeof(p_meta) is distinct from 'object' then
    return false;
  end if;

  if jsonb_typeof(p_meta -> 'eligibility_confirmed') is distinct from 'boolean'
     or (p_meta -> 'eligibility_confirmed')::boolean is distinct from true then
    return false;
  end if;

  if jsonb_typeof(p_meta -> 'terms_accepted') is distinct from 'boolean'
     or (p_meta -> 'terms_accepted')::boolean is distinct from true then
    return false;
  end if;

  if jsonb_typeof(p_meta -> 'privacy_acknowledged') is distinct from 'boolean'
     or (p_meta -> 'privacy_acknowledged')::boolean is distinct from true then
    return false;
  end if;

  if jsonb_typeof(p_meta -> 'eligibility_version') is distinct from 'string'
     or jsonb_typeof(p_meta -> 'terms_version') is distinct from 'string'
     or jsonb_typeof(p_meta -> 'privacy_version') is distinct from 'string' then
    return false;
  end if;

  select current_version into v_terms_version
  from public.policy_versions
  where policy_type = 'terms';

  select current_version into v_privacy_version
  from public.policy_versions
  where policy_type = 'privacy';

  select current_version into v_eligibility_version
  from public.policy_versions
  where policy_type = 'eligibility_18_plus';

  if v_terms_version is null
     or v_privacy_version is null
     or v_eligibility_version is null then
    return false;
  end if;

  if (p_meta ->> 'terms_version') is distinct from v_terms_version
     or (p_meta ->> 'privacy_version') is distinct from v_privacy_version
     or (p_meta ->> 'eligibility_version') is distinct from v_eligibility_version then
    return false;
  end if;

  return true;
end;
$$;

revoke all on function public.algolens_validate_registration_metadata(jsonb) from public, anon, authenticated;
grant execute on function public.algolens_validate_registration_metadata(jsonb) to service_role;

-- -----------------------------------------------------------------------------
-- 4. Supabase "Before User Created" Postgres Auth Hook (Fail-Closed)
-- -----------------------------------------------------------------------------
-- Configure in Supabase Dashboard -> Authentication -> Hooks -> Before User Created
-- -> Postgres Function: `public.algolens_before_user_created`
-- Availability and runtime compatibility must be verified live before launch.
create or replace function public.algolens_before_user_created(event jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user jsonb;
  v_email text;
  v_phone text;
  v_meta jsonb;
begin
  if event is null or jsonb_typeof(event) is distinct from 'object' then
    return jsonb_build_object(
      'error', jsonb_build_object(
        'http_code', 400,
        'message', 'Invalid registration payload.'
      )
    );
  end if;

  v_user := event -> 'user';
  if v_user is null or jsonb_typeof(v_user) is distinct from 'object' then
    return jsonb_build_object(
      'error', jsonb_build_object(
        'http_code', 400,
        'message', 'Missing registration user details.'
      )
    );
  end if;

  if jsonb_typeof(v_user -> 'is_anonymous') = 'boolean'
     and (v_user -> 'is_anonymous')::boolean is true then
    return jsonb_build_object(
      'error', jsonb_build_object(
        'http_code', 400,
        'message', 'Anonymous registration is disabled.'
      )
    );
  end if;

  v_email := trim(coalesce(v_user ->> 'email', ''));
  v_phone := trim(coalesce(v_user ->> 'phone', ''));
  if char_length(v_email) = 0 or char_length(v_phone) > 0 then
    return jsonb_build_object(
      'error', jsonb_build_object(
        'http_code', 400,
        'message', 'Email-only registration is required.'
      )
    );
  end if;

  v_meta := v_user -> 'user_metadata';
  if public.algolens_validate_registration_metadata(v_meta) is distinct from true then
    return jsonb_build_object(
      'error', jsonb_build_object(
        'http_code', 400,
        'message', 'Registration requires 18+ eligibility confirmation, current Terms of Use acceptance, and Privacy Notice acknowledgment.'
      )
    );
  end if;

  return '{}'::jsonb;
end;
$$;

revoke all on function public.algolens_before_user_created(jsonb) from public, anon, authenticated;
grant usage on schema public to supabase_auth_admin;
grant execute on function public.algolens_before_user_created(jsonb) to supabase_auth_admin, service_role;

-- -----------------------------------------------------------------------------
-- 5. Update `algolens_handle_new_user()` (Exclusive Trusted `'signup'` Source)
-- -----------------------------------------------------------------------------
create or replace function public.algolens_handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_display_name text;
  v_terms_version text;
  v_privacy_version text;
  v_eligibility_version text;
begin
  v_display_name := left(trim(coalesce(new.raw_user_meta_data ->> 'display_name', '')), 80);

  insert into public.profiles (id, display_name)
  values (new.id, v_display_name)
  on conflict (id) do nothing;

  if public.algolens_validate_registration_metadata(new.raw_user_meta_data) is true then
    select current_version into v_terms_version
    from public.policy_versions
    where policy_type = 'terms';

    select current_version into v_privacy_version
    from public.policy_versions
    where policy_type = 'privacy';

    select current_version into v_eligibility_version
    from public.policy_versions
    where policy_type = 'eligibility_18_plus';

    if v_terms_version is not null
       and v_privacy_version is not null
       and v_eligibility_version is not null then
      insert into public.user_policy_acceptances (user_id, policy_type, policy_version, accepted_at, source)
      values
        (new.id, 'eligibility_18_plus', v_eligibility_version, now(), 'signup'),
        (new.id, 'terms', v_terms_version, now(), 'signup'),
        (new.id, 'privacy', v_privacy_version, now(), 'signup')
      on conflict (user_id, policy_type, policy_version) do nothing;
    end if;
  end if;

  return new;
end;
$$;

revoke all on function public.algolens_handle_new_user() from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- 6. Eligibility-Scope Helper & Current Policy Acceptance Verification
-- -----------------------------------------------------------------------------
-- Determines whether 18+ eligibility confirmation applies to `p_user_id`:
-- applies to accounts created at/after the 18+ policy effective timestamp or
-- accounts that already hold an `'eligibility_18_plus'` record.
-- Pre-migration existing accounts are NOT auto-classified as adults and are NOT
-- forced to attest 18+; they remain subject to current `'terms'` and `'privacy'`.
create or replace function public.algolens_user_requires_eligibility_attestation(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select coalesce(
    p_user_id is not null
    and exists (
      select 1
      from auth.users u
      join public.policy_versions pv
        on pv.policy_type = 'eligibility_18_plus'
      where u.id = p_user_id
        and (
          u.created_at >= pv.effective_at
          or exists (
            select 1
            from public.user_policy_acceptances upa
            where upa.user_id = p_user_id
              and upa.policy_type = 'eligibility_18_plus'
          )
        )
    ),
    false
  );
$$;

revoke all on function public.algolens_user_requires_eligibility_attestation(uuid) from public, anon, authenticated;
grant execute on function public.algolens_user_requires_eligibility_attestation(uuid) to service_role;

-- Always returns boolean TRUE or FALSE; never returns SQL NULL.
create or replace function public.algolens_user_has_current_policy_acceptances(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select coalesce(
    p_user_id is not null
    and p_user_id is not distinct from (select auth.uid())
    and exists (
      select 1
      from auth.users u
      where u.id = p_user_id
        and u.deleted_at is null
        and u.email_confirmed_at is not null
        and coalesce(u.is_anonymous, false) = false
    )
    and exists (
      select 1
      from public.policy_versions pv
      join public.user_policy_acceptances upa
        on upa.user_id = p_user_id
       and upa.policy_type = pv.policy_type
       and upa.policy_version = pv.current_version
      where pv.policy_type = 'terms'
    )
    and exists (
      select 1
      from public.policy_versions pv
      join public.user_policy_acceptances upa
        on upa.user_id = p_user_id
       and upa.policy_type = pv.policy_type
       and upa.policy_version = pv.current_version
      where pv.policy_type = 'privacy'
    )
    and (
      not public.algolens_user_requires_eligibility_attestation(p_user_id)
      or exists (
        select 1
        from public.policy_versions pv
        join public.user_policy_acceptances upa
          on upa.user_id = p_user_id
         and upa.policy_type = pv.policy_type
         and upa.policy_version = pv.current_version
        where pv.policy_type = 'eligibility_18_plus'
      )
    ),
    false
  );
$$;

revoke all on function public.algolens_user_has_current_policy_acceptances(uuid) from public, anon;
grant execute on function public.algolens_user_has_current_policy_acceptances(uuid) to authenticated, service_role;

create or replace function public.algolens_get_policy_acceptance_status()
returns jsonb
language plpgsql
stable
security definer
set search_path = public, auth
as $$
declare
  v_user_id uuid := auth.uid();
  v_versions jsonb;
  v_acceptances jsonb;
  v_satisfied boolean;
  v_eligibility_required boolean;
begin
  if v_user_id is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;

  select coalesce(
    jsonb_object_agg(pv.policy_type, pv.current_version),
    '{}'::jsonb
  )
  into v_versions
  from public.policy_versions pv;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'policyType', upa.policy_type,
        'policyVersion', upa.policy_version,
        'acceptedAt', upa.accepted_at,
        'source', upa.source
      )
      order by upa.accepted_at desc, upa.policy_type asc
    ),
    '[]'::jsonb
  )
  into v_acceptances
  from public.user_policy_acceptances upa
  where upa.user_id = v_user_id;

  v_eligibility_required := coalesce(
    public.algolens_user_requires_eligibility_attestation(v_user_id),
    false
  );
  v_satisfied := coalesce(
    public.algolens_user_has_current_policy_acceptances(v_user_id),
    false
  );

  return jsonb_build_object(
    'satisfied', v_satisfied,
    'eligibilityRequired', v_eligibility_required,
    'existingAccountEligibilityPending', (not v_eligibility_required),
    'currentVersions', v_versions,
    'acceptances', v_acceptances
  );
end;
$$;

revoke all on function public.algolens_get_policy_acceptance_status() from public, anon;
grant execute on function public.algolens_get_policy_acceptance_status() to authenticated;

-- -----------------------------------------------------------------------------
-- 7. Authenticated Policy Acceptance RPC (Server-Determined Source & Time)
-- -----------------------------------------------------------------------------
-- Does NOT accept a client-chosen `source` or timestamp.
-- Server sets `accepted_at := now()` and determines `source` strictly from
-- whether `v_user_id` has prior policy acceptance history (`'policy_update'` vs
-- `'existing_account_acknowledgment'`). Never writes `'signup'`.
create or replace function public.algolens_record_policy_acceptances(
  p_terms_accepted boolean,
  p_terms_version text,
  p_privacy_acknowledged boolean,
  p_privacy_version text,
  p_eligibility_confirmed boolean default null,
  p_eligibility_version text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_user_id uuid := auth.uid();
  v_terms_version text;
  v_privacy_version text;
  v_eligibility_version text;
  v_eligibility_required boolean;
  v_has_prior_acceptances boolean;
  v_source text;
begin
  if v_user_id is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;

  if not exists (
    select 1
    from auth.users u
    where u.id = v_user_id
      and u.deleted_at is null
      and u.email_confirmed_at is not null
      and coalesce(u.is_anonymous, false) = false
  ) then
    raise exception 'Verified authenticated account is unavailable.' using errcode = '42501';
  end if;

  if p_terms_accepted is distinct from true
     or p_privacy_acknowledged is distinct from true then
    raise exception 'Terms acceptance and Privacy acknowledgment are required.'
      using errcode = '22023';
  end if;

  select current_version into v_terms_version
  from public.policy_versions
  where policy_type = 'terms';

  select current_version into v_privacy_version
  from public.policy_versions
  where policy_type = 'privacy';

  select current_version into v_eligibility_version
  from public.policy_versions
  where policy_type = 'eligibility_18_plus';

  if v_terms_version is null
     or v_privacy_version is null
     or v_eligibility_version is null then
    raise exception 'Policy version registry is unavailable.' using errcode = '22023';
  end if;

  if p_terms_version is distinct from v_terms_version
     or p_privacy_version is distinct from v_privacy_version then
    raise exception 'Unsupported or outdated policy version.' using errcode = '22023';
  end if;

  v_eligibility_required := coalesce(
    public.algolens_user_requires_eligibility_attestation(v_user_id),
    false
  );

  if v_eligibility_required then
    if p_eligibility_confirmed is distinct from true then
      raise exception '18+ eligibility confirmation is required.' using errcode = '22023';
    end if;
    if p_eligibility_version is distinct from v_eligibility_version then
      raise exception 'Unsupported or outdated policy version.' using errcode = '22023';
    end if;
  end if;

  select exists (
    select 1
    from public.user_policy_acceptances upa
    where upa.user_id = v_user_id
  )
  into v_has_prior_acceptances;

  v_source := case
    when v_has_prior_acceptances then 'policy_update'
    else 'existing_account_acknowledgment'
  end;

  insert into public.user_policy_acceptances (user_id, policy_type, policy_version, accepted_at, source)
  values
    (v_user_id, 'terms', v_terms_version, now(), v_source),
    (v_user_id, 'privacy', v_privacy_version, now(), v_source)
  on conflict (user_id, policy_type, policy_version) do nothing;

  if v_eligibility_required then
    insert into public.user_policy_acceptances (user_id, policy_type, policy_version, accepted_at, source)
    values (v_user_id, 'eligibility_18_plus', v_eligibility_version, now(), v_source)
    on conflict (user_id, policy_type, policy_version) do nothing;
  end if;

  return public.algolens_get_policy_acceptance_status();
end;
$$;

revoke all on function public.algolens_record_policy_acceptances(
  boolean, text, boolean, text, boolean, text
) from public, anon;
grant execute on function public.algolens_record_policy_acceptances(
  boolean, text, boolean, text, boolean, text
) to authenticated;

-- -----------------------------------------------------------------------------
-- 8. Gate Data Creation / Sync Mutations via Both Updated & Restrictive RLS
-- -----------------------------------------------------------------------------
-- Preserves `SELECT` (for JSON export) and `DELETE` (for account deletion).
-- Restrictive policies guarantee no permissive policy can bypass policy checks.

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert to authenticated
  with check (
    (select auth.uid()) = id
    and public.algolens_user_has_current_policy_acceptances((select auth.uid()))
  );

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update to authenticated
  using (
    (select auth.uid()) = id
    and public.algolens_user_has_current_policy_acceptances((select auth.uid()))
  )
  with check (
    (select auth.uid()) = id
    and public.algolens_user_has_current_policy_acceptances((select auth.uid()))
  );

drop policy if exists "profiles_require_policy_insert" on public.profiles;
create policy "profiles_require_policy_insert"
  on public.profiles as restrictive for insert to authenticated
  with check (public.algolens_user_has_current_policy_acceptances((select auth.uid())));

drop policy if exists "profiles_require_policy_update" on public.profiles;
create policy "profiles_require_policy_update"
  on public.profiles as restrictive for update to authenticated
  using (public.algolens_user_has_current_policy_acceptances((select auth.uid())))
  with check (public.algolens_user_has_current_policy_acceptances((select auth.uid())));

drop policy if exists "user_preferences_insert_own" on public.user_preferences;
create policy "user_preferences_insert_own"
  on public.user_preferences for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and public.algolens_user_has_current_policy_acceptances((select auth.uid()))
  );

drop policy if exists "user_preferences_update_own" on public.user_preferences;
create policy "user_preferences_update_own"
  on public.user_preferences for update to authenticated
  using (
    (select auth.uid()) = user_id
    and public.algolens_user_has_current_policy_acceptances((select auth.uid()))
  )
  with check (
    (select auth.uid()) = user_id
    and public.algolens_user_has_current_policy_acceptances((select auth.uid()))
  );

drop policy if exists "user_preferences_require_policy_insert" on public.user_preferences;
create policy "user_preferences_require_policy_insert"
  on public.user_preferences as restrictive for insert to authenticated
  with check (public.algolens_user_has_current_policy_acceptances((select auth.uid())));

drop policy if exists "user_preferences_require_policy_update" on public.user_preferences;
create policy "user_preferences_require_policy_update"
  on public.user_preferences as restrictive for update to authenticated
  using (public.algolens_user_has_current_policy_acceptances((select auth.uid())))
  with check (public.algolens_user_has_current_policy_acceptances((select auth.uid())));

drop policy if exists "user_algorithm_progress_insert_own" on public.user_algorithm_progress;
create policy "user_algorithm_progress_insert_own"
  on public.user_algorithm_progress for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and public.algolens_user_has_current_policy_acceptances((select auth.uid()))
  );

drop policy if exists "user_algorithm_progress_update_own" on public.user_algorithm_progress;
create policy "user_algorithm_progress_update_own"
  on public.user_algorithm_progress for update to authenticated
  using (
    (select auth.uid()) = user_id
    and public.algolens_user_has_current_policy_acceptances((select auth.uid()))
  )
  with check (
    (select auth.uid()) = user_id
    and public.algolens_user_has_current_policy_acceptances((select auth.uid()))
  );

drop policy if exists "user_algorithm_progress_require_policy_insert" on public.user_algorithm_progress;
create policy "user_algorithm_progress_require_policy_insert"
  on public.user_algorithm_progress as restrictive for insert to authenticated
  with check (public.algolens_user_has_current_policy_acceptances((select auth.uid())));

drop policy if exists "user_algorithm_progress_require_policy_update" on public.user_algorithm_progress;
create policy "user_algorithm_progress_require_policy_update"
  on public.user_algorithm_progress as restrictive for update to authenticated
  using (public.algolens_user_has_current_policy_acceptances((select auth.uid())))
  with check (public.algolens_user_has_current_policy_acceptances((select auth.uid())));

drop policy if exists "user_saved_algorithms_insert_own" on public.user_saved_algorithms;
create policy "user_saved_algorithms_insert_own"
  on public.user_saved_algorithms for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and public.algolens_user_has_current_policy_acceptances((select auth.uid()))
  );

drop policy if exists "user_saved_algorithms_update_own" on public.user_saved_algorithms;
create policy "user_saved_algorithms_update_own"
  on public.user_saved_algorithms for update to authenticated
  using (
    (select auth.uid()) = user_id
    and public.algolens_user_has_current_policy_acceptances((select auth.uid()))
  )
  with check (
    (select auth.uid()) = user_id
    and public.algolens_user_has_current_policy_acceptances((select auth.uid()))
  );

drop policy if exists "user_saved_algorithms_require_policy_insert" on public.user_saved_algorithms;
create policy "user_saved_algorithms_require_policy_insert"
  on public.user_saved_algorithms as restrictive for insert to authenticated
  with check (public.algolens_user_has_current_policy_acceptances((select auth.uid())));

drop policy if exists "user_saved_algorithms_require_policy_update" on public.user_saved_algorithms;
create policy "user_saved_algorithms_require_policy_update"
  on public.user_saved_algorithms as restrictive for update to authenticated
  using (public.algolens_user_has_current_policy_acceptances((select auth.uid())))
  with check (public.algolens_user_has_current_policy_acceptances((select auth.uid())));

drop policy if exists "user_learning_activity_insert_own" on public.user_learning_activity;
create policy "user_learning_activity_insert_own"
  on public.user_learning_activity for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and public.algolens_user_has_current_policy_acceptances((select auth.uid()))
  );

drop policy if exists "user_learning_activity_update_own" on public.user_learning_activity;
create policy "user_learning_activity_update_own"
  on public.user_learning_activity for update to authenticated
  using (
    (select auth.uid()) = user_id
    and public.algolens_user_has_current_policy_acceptances((select auth.uid()))
  )
  with check (
    (select auth.uid()) = user_id
    and public.algolens_user_has_current_policy_acceptances((select auth.uid()))
  );

drop policy if exists "user_learning_activity_require_policy_insert" on public.user_learning_activity;
create policy "user_learning_activity_require_policy_insert"
  on public.user_learning_activity as restrictive for insert to authenticated
  with check (public.algolens_user_has_current_policy_acceptances((select auth.uid())));

drop policy if exists "user_learning_activity_require_policy_update" on public.user_learning_activity;
create policy "user_learning_activity_require_policy_update"
  on public.user_learning_activity as restrictive for update to authenticated
  using (public.algolens_user_has_current_policy_acceptances((select auth.uid())))
  with check (public.algolens_user_has_current_policy_acceptances((select auth.uid())));

drop policy if exists "avatars_insert_own" on storage.objects;
create policy "avatars_insert_own"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and public.algolens_avatar_write_allowed((select auth.uid()))
    and public.algolens_user_has_current_policy_acceptances((select auth.uid()))
  );

drop policy if exists "avatars_update_own" on storage.objects;
create policy "avatars_update_own"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and public.algolens_avatar_write_allowed((select auth.uid()))
    and public.algolens_user_has_current_policy_acceptances((select auth.uid()))
  )
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and public.algolens_avatar_write_allowed((select auth.uid()))
    and public.algolens_user_has_current_policy_acceptances((select auth.uid()))
  );
