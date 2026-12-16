-- =============================================================================
-- AlgoLens v5.0.1 — Minimal Representative Supabase Compatibility Fixture
-- =============================================================================
-- Target: Isolated local PostgreSQL database (`algolens_registration_test`)
--         via local Unix socket (`/var/run/postgresql`).
-- Purpose: Provides only the minimal `auth`, `storage`, and role primitives
--          required to execute all five AlgoLens production migrations verbatim
--          without modifying production migrations.
-- =============================================================================

-- Safety guard: refuse to execute against anything other than the designated
-- local isolated test database.
do $$
begin
  if current_database() <> 'algolens_registration_test' then
    raise exception 'Refusing to run test fixture on database "%" (expected "algolens_registration_test").',
      current_database();
  end if;
end;
$$;

-- Reset schemas cleanly for repeatable runs
drop schema if exists test_harness cascade;
drop schema if exists storage cascade;
drop schema if exists auth cascade;
drop schema if exists public cascade;

create schema public;
create schema auth;
create schema storage;

-- -----------------------------------------------------------------------------
-- 1. Supabase-compatible nonprivileged & runtime roles
-- -----------------------------------------------------------------------------
do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then
    create role anon nologin nosuperuser nocreatedb nocreaterole nobypassrls;
  else
    alter role anon nologin nosuperuser nocreatedb nocreaterole nobypassrls;
  end if;

  if not exists (select 1 from pg_roles where rolname = 'authenticated') then
    create role authenticated nologin nosuperuser nocreatedb nocreaterole nobypassrls;
  else
    alter role authenticated nologin nosuperuser nocreatedb nocreaterole nobypassrls;
  end if;

  if not exists (select 1 from pg_roles where rolname = 'service_role') then
    create role service_role nologin nosuperuser nocreatedb nocreaterole bypassrls;
  else
    alter role service_role nologin nosuperuser nocreatedb nocreaterole bypassrls;
  end if;

  if not exists (select 1 from pg_roles where rolname = 'supabase_auth_admin') then
    create role supabase_auth_admin nologin nosuperuser nocreatedb nocreaterole nobypassrls;
  else
    alter role supabase_auth_admin nologin nosuperuser nocreatedb nocreaterole nobypassrls;
  end if;
end;
$$;

revoke all on schema public from public;
grant usage on schema public to anon, authenticated, service_role, supabase_auth_admin;

-- -----------------------------------------------------------------------------
-- 2. Minimal `auth` Schema (users, sessions, uid())
-- -----------------------------------------------------------------------------
create table auth.users (
  id uuid primary key default gen_random_uuid(),
  email text null,
  phone text null,
  raw_user_meta_data jsonb not null default '{}'::jsonb,
  is_anonymous boolean not null default false,
  email_confirmed_at timestamptz null,
  deleted_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table auth.sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  not_after timestamptz null,
  created_at timestamptz not null default now()
);

create or replace function auth.uid()
returns uuid
language sql
stable
as $$
  select nullif(
    coalesce(
      nullif(current_setting('request.jwt.claim.sub', true), ''),
      (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')
    ),
    ''
  )::uuid;
$$;

revoke all on schema auth from public;
grant usage on schema auth to anon, authenticated, service_role, supabase_auth_admin;

revoke all on table auth.users from public, anon, authenticated;
revoke all on table auth.sessions from public, anon, authenticated;
grant select, insert, update, delete on table auth.users, auth.sessions to service_role, supabase_auth_admin;

revoke all on function auth.uid() from public;
grant execute on function auth.uid() to anon, authenticated, service_role, supabase_auth_admin;

-- -----------------------------------------------------------------------------
-- 3. Minimal `storage` Schema (buckets, objects, foldername())
-- -----------------------------------------------------------------------------
create table storage.buckets (
  id text primary key,
  name text not null,
  public boolean not null default false,
  file_size_limit bigint null,
  allowed_mime_types text[] null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table storage.objects (
  id uuid primary key default gen_random_uuid(),
  bucket_id text not null references storage.buckets(id) on delete cascade,
  name text not null,
  owner uuid null references auth.users(id) on delete set null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint uq_storage_objects_bucket_name unique (bucket_id, name)
);

alter table storage.objects enable row level security;
alter table storage.objects force row level security;

create or replace function storage.foldername(name text)
returns text[]
language plpgsql
immutable
as $$
declare
  _parts text[];
begin
  if name is null then
    return null;
  end if;
  _parts := string_to_array(name, '/');
  if array_length(_parts, 1) is null or array_length(_parts, 1) <= 1 then
    return '{}'::text[];
  end if;
  return _parts[1:array_length(_parts, 1) - 1];
end;
$$;

revoke all on schema storage from public;
grant usage on schema storage to anon, authenticated, service_role;

revoke all on table storage.buckets, storage.objects from public, anon, authenticated;
grant select on table storage.buckets to authenticated, service_role;
grant insert, update, delete on table storage.buckets to service_role;
grant select on table storage.objects to anon;
grant select, insert, update, delete on table storage.objects to authenticated, service_role;

revoke all on function storage.foldername(text) from public;
grant execute on function storage.foldername(text) to anon, authenticated, service_role;
