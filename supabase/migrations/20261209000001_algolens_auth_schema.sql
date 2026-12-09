-- =============================================================================
-- AlgoLens P01.1 — Authentication Profile, Preferences, Progress & Sync Schema
-- =============================================================================
-- Privacy-by-design:
-- - Credentials, password hashes, and OTPs remain exclusively in Supabase Auth.
-- - Application tables store only minimal educational & presentation data.
-- - All tables enforce Row Level Security scoped strictly to auth.uid().
-- =============================================================================

create extension if not exists pgcrypto;

-- -----------------------------------------------------------------------------
-- 1. Shared updated_at trigger helper
-- -----------------------------------------------------------------------------
create or replace function public.algolens_set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- 2. Private User Profiles (Presentation Identity Only)
-- -----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 80),
  avatar_path text null check (avatar_path is null or char_length(avatar_path) <= 255),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.algolens_set_updated_at();

-- -----------------------------------------------------------------------------
-- 3. Synchronized Preferences
-- -----------------------------------------------------------------------------
create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  theme text not null default 'dark' check (theme in ('dark', 'light', 'system')),
  motion_preference text not null default 'standard' check (motion_preference in ('reduced', 'standard', 'expressive')),
  preferences_payload jsonb not null default '{}'::jsonb,
  schema_version integer not null default 1 check (schema_version >= 1),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_user_preferences_updated_at on public.user_preferences;
create trigger trg_user_preferences_updated_at
  before update on public.user_preferences
  for each row execute function public.algolens_set_updated_at();

-- -----------------------------------------------------------------------------
-- 4. Algorithm Curriculum Progress
-- -----------------------------------------------------------------------------
create table if not exists public.user_algorithm_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  algorithm_id text not null check (char_length(algorithm_id) between 1 and 120),
  status text not null check (status in ('planned', 'available', 'in_progress', 'completed')),
  first_studied_at timestamptz not null default now(),
  last_studied_at timestamptz not null default now(),
  completed_at timestamptz null,
  schema_version integer not null default 1 check (schema_version >= 1),
  updated_at timestamptz not null default now(),
  constraint uq_user_algorithm_progress unique (user_id, algorithm_id)
);

create index if not exists idx_user_algorithm_progress_user_updated
  on public.user_algorithm_progress (user_id, updated_at desc);

drop trigger if exists trg_user_algorithm_progress_updated_at on public.user_algorithm_progress;
create trigger trg_user_algorithm_progress_updated_at
  before update on public.user_algorithm_progress
  for each row execute function public.algolens_set_updated_at();

-- -----------------------------------------------------------------------------
-- 5. Saved Algorithms (Bookmarks with Tombstone Support)
-- -----------------------------------------------------------------------------
create table if not exists public.user_saved_algorithms (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  algorithm_id text not null check (char_length(algorithm_id) between 1 and 120),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz null,
  constraint uq_user_saved_algorithms unique (user_id, algorithm_id)
);

create index if not exists idx_user_saved_algorithms_user_active
  on public.user_saved_algorithms (user_id, created_at desc)
  where deleted_at is null;

drop trigger if exists trg_user_saved_algorithms_updated_at on public.user_saved_algorithms;
create trigger trg_user_saved_algorithms_updated_at
  before update on public.user_saved_algorithms
  for each row execute function public.algolens_set_updated_at();

-- -----------------------------------------------------------------------------
-- 6. Genuine Learning Activity Log (Idempotent Event IDs)
-- -----------------------------------------------------------------------------
create table if not exists public.user_learning_activity (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  event_id text not null check (char_length(event_id) between 1 and 160),
  algorithm_id text null check (algorithm_id is null or char_length(algorithm_id) <= 120),
  activity_type text not null check (activity_type in ('workspace_visit', 'algorithm_run', 'progress_update', 'bookmark')),
  occurred_at timestamptz not null default now(),
  metadata jsonb not null default '{}'::jsonb,
  constraint uq_user_learning_activity_event unique (user_id, event_id)
);

create index if not exists idx_user_learning_activity_user_occurred
  on public.user_learning_activity (user_id, occurred_at desc);

-- -----------------------------------------------------------------------------
-- 7. Idempotent Profile Creation Trigger on auth.users
-- -----------------------------------------------------------------------------
-- Safely initializes a blank/display-name profile row when a new auth user is
-- created. Does not copy emails, phone numbers, or secrets into public.profiles.
create or replace function public.algolens_handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_display_name text;
begin
  v_display_name := left(trim(coalesce(new.raw_user_meta_data ->> 'display_name', '')), 80);

  insert into public.profiles (id, display_name)
  values (new.id, v_display_name)
  on conflict (id) do nothing;

  return new;
end;
$$;

revoke all on function public.algolens_handle_new_user() from public;
revoke all on function public.algolens_handle_new_user() from anon;
revoke all on function public.algolens_handle_new_user() from authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.algolens_handle_new_user();

-- -----------------------------------------------------------------------------
-- 8. Mandatory Row Level Security (RLS)
-- -----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.profiles force row level security;

alter table public.user_preferences enable row level security;
alter table public.user_preferences force row level security;

alter table public.user_algorithm_progress enable row level security;
alter table public.user_algorithm_progress force row level security;

alter table public.user_saved_algorithms enable row level security;
alter table public.user_saved_algorithms force row level security;

alter table public.user_learning_activity enable row level security;
alter table public.user_learning_activity force row level security;

-- Revoke anonymous/public privileges explicitly and grant scoped authenticated access (subject to RLS)
revoke all on public.profiles from anon;
revoke all on public.user_preferences from anon;
revoke all on public.user_algorithm_progress from anon;
revoke all on public.user_saved_algorithms from anon;
revoke all on public.user_learning_activity from anon;

revoke all on public.profiles from public;
revoke all on public.user_preferences from public;
revoke all on public.user_algorithm_progress from public;
revoke all on public.user_saved_algorithms from public;
revoke all on public.user_learning_activity from public;

grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.user_preferences to authenticated;
grant select, insert, update, delete on public.user_algorithm_progress to authenticated;
grant select, insert, update, delete on public.user_saved_algorithms to authenticated;
grant select, insert, update, delete on public.user_learning_activity to authenticated;

-- Profiles policies
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert to authenticated
  with check ((select auth.uid()) = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

drop policy if exists "profiles_delete_own" on public.profiles;
create policy "profiles_delete_own"
  on public.profiles for delete to authenticated
  using ((select auth.uid()) = id);

-- User Preferences policies
drop policy if exists "user_preferences_select_own" on public.user_preferences;
create policy "user_preferences_select_own"
  on public.user_preferences for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "user_preferences_insert_own" on public.user_preferences;
create policy "user_preferences_insert_own"
  on public.user_preferences for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "user_preferences_update_own" on public.user_preferences;
create policy "user_preferences_update_own"
  on public.user_preferences for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "user_preferences_delete_own" on public.user_preferences;
create policy "user_preferences_delete_own"
  on public.user_preferences for delete to authenticated
  using ((select auth.uid()) = user_id);

-- User Algorithm Progress policies
drop policy if exists "user_algorithm_progress_select_own" on public.user_algorithm_progress;
create policy "user_algorithm_progress_select_own"
  on public.user_algorithm_progress for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "user_algorithm_progress_insert_own" on public.user_algorithm_progress;
create policy "user_algorithm_progress_insert_own"
  on public.user_algorithm_progress for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "user_algorithm_progress_update_own" on public.user_algorithm_progress;
create policy "user_algorithm_progress_update_own"
  on public.user_algorithm_progress for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "user_algorithm_progress_delete_own" on public.user_algorithm_progress;
create policy "user_algorithm_progress_delete_own"
  on public.user_algorithm_progress for delete to authenticated
  using ((select auth.uid()) = user_id);

-- User Saved Algorithms policies
drop policy if exists "user_saved_algorithms_select_own" on public.user_saved_algorithms;
create policy "user_saved_algorithms_select_own"
  on public.user_saved_algorithms for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "user_saved_algorithms_insert_own" on public.user_saved_algorithms;
create policy "user_saved_algorithms_insert_own"
  on public.user_saved_algorithms for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "user_saved_algorithms_update_own" on public.user_saved_algorithms;
create policy "user_saved_algorithms_update_own"
  on public.user_saved_algorithms for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "user_saved_algorithms_delete_own" on public.user_saved_algorithms;
create policy "user_saved_algorithms_delete_own"
  on public.user_saved_algorithms for delete to authenticated
  using ((select auth.uid()) = user_id);

-- User Learning Activity policies
drop policy if exists "user_learning_activity_select_own" on public.user_learning_activity;
create policy "user_learning_activity_select_own"
  on public.user_learning_activity for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "user_learning_activity_insert_own" on public.user_learning_activity;
create policy "user_learning_activity_insert_own"
  on public.user_learning_activity for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "user_learning_activity_update_own" on public.user_learning_activity;
create policy "user_learning_activity_update_own"
  on public.user_learning_activity for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "user_learning_activity_delete_own" on public.user_learning_activity;
create policy "user_learning_activity_delete_own"
  on public.user_learning_activity for delete to authenticated
  using ((select auth.uid()) = user_id);
