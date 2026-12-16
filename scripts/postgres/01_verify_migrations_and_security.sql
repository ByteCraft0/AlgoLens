-- =============================================================================
-- AlgoLens v5.0.1 — Actual PostgreSQL Migration & Security Verification Suite
-- =============================================================================
-- Executes real database assertions (no SQL string matching) against all five
-- migrations applied onto `algolens_registration_test` via local Unix socket.
-- Stops immediately on any failed assertion (requires psql -v ON_ERROR_STOP=1).
-- =============================================================================

do $$
begin
  if current_database() <> 'algolens_registration_test' then
    raise exception 'Refusing to run verification suite on database "%" (expected "algolens_registration_test").',
      current_database();
  end if;
end;
$$;

drop schema if exists test_harness cascade;
create schema test_harness;

create table test_harness.results (
  seq integer generated always as identity primary key,
  category text not null,
  test_name text not null,
  passed boolean not null,
  detail text null
);

create table test_harness.vars (
  key text primary key,
  val text not null
);

create or replace function test_harness.assert_true(
  p_category text,
  p_name text,
  p_cond boolean,
  p_detail text default null
)
returns void
language plpgsql
security definer
set search_path = test_harness, pg_temp
as $$
begin
  if p_cond is distinct from true then
    raise exception 'ASSERTION FAILED [%] %: %',
      p_category, p_name, coalesce(p_detail, 'condition evaluated to false or NULL');
  end if;

  insert into test_harness.results (category, test_name, passed, detail)
  values (p_category, p_name, true, p_detail);
end;
$$;

grant usage on schema test_harness to anon, authenticated, service_role, supabase_auth_admin;
grant select on table test_harness.vars to authenticated, service_role, supabase_auth_admin;
grant execute on function test_harness.assert_true(text, text, boolean, text)
  to anon, authenticated, service_role, supabase_auth_admin;

-- =============================================================================
-- 1. Schema, RLS, Bucket, Privilege Matrix & Function Grant Verification
-- =============================================================================
do $$
declare
  v_table text;
  v_rls_enabled boolean;
  v_rls_forced boolean;
  v_bucket record;
  v_discrepancy_count integer;
  v_restrictive_count integer;
begin
  -- Verify all 8 public tables exist with ENABLE + FORCE ROW LEVEL SECURITY
  foreach v_table in array array[
    'profiles',
    'user_preferences',
    'user_algorithm_progress',
    'user_saved_algorithms',
    'user_learning_activity',
    'account_deletion_challenges',
    'policy_versions',
    'user_policy_acceptances'
  ] loop
    select c.relrowsecurity, c.relforcerowsecurity
    into v_rls_enabled, v_rls_forced
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relname = v_table
      and c.relkind = 'r';

    perform test_harness.assert_true(
      'schema_rls',
      format('table_%s_rls_enabled_and_forced', v_table),
      v_rls_enabled is true and v_rls_forced is true,
      format('enabled=%s forced=%s', v_rls_enabled, v_rls_forced)
    );
  end loop;

  -- Verify storage.buckets 'avatars' configuration
  select id, public, file_size_limit, allowed_mime_types
  into v_bucket
  from storage.buckets
  where id = 'avatars';

  perform test_harness.assert_true(
    'schema_storage',
    'avatars_bucket_private_limits_and_mimes',
    v_bucket.id = 'avatars'
      and v_bucket.public is false
      and v_bucket.file_size_limit = 2097152
      and v_bucket.allowed_mime_types = array['image/png', 'image/jpeg', 'image/webp'],
    format('public=%s limit=%s mimes=%s', v_bucket.public, v_bucket.file_size_limit, v_bucket.allowed_mime_types)
  );

  -- Verify effective table privilege matrix across anon, authenticated, service_role
  with matrix as (
    select
      r.role_name,
      t.table_name,
      p.priv_name,
      has_table_privilege(r.role_name, format('public.%I', t.table_name), p.priv_name) as actual,
      case
        when r.role_name = 'service_role' then true
        when r.role_name = 'authenticated' and t.table_name in (
          'profiles',
          'user_preferences',
          'user_algorithm_progress',
          'user_saved_algorithms',
          'user_learning_activity'
        ) then true
        when r.role_name = 'authenticated' and t.table_name in (
          'policy_versions',
          'user_policy_acceptances'
        ) then (p.priv_name = 'SELECT')
        else false
      end as expected,
      has_table_privilege(r.role_name, format('public.%I', t.table_name), p.priv_name || ' WITH GRANT OPTION') as can_delegate
    from unnest(array['anon', 'authenticated', 'service_role']) as r(role_name)
    cross join unnest(array[
      'profiles',
      'user_preferences',
      'user_algorithm_progress',
      'user_saved_algorithms',
      'user_learning_activity',
      'account_deletion_challenges',
      'policy_versions',
      'user_policy_acceptances'
    ]) as t(table_name)
    cross join unnest(array['SELECT', 'INSERT', 'UPDATE', 'DELETE']) as p(priv_name)
  )
  select count(*)
  into v_discrepancy_count
  from matrix
  where actual is distinct from expected or can_delegate is true;

  perform test_harness.assert_true(
    'privileges',
    'effective_table_privilege_matrix_zero_discrepancies',
    v_discrepancy_count = 0,
    format('discrepancies=%s', v_discrepancy_count)
  );

  -- Verify function execution privileges
  perform test_harness.assert_true(
    'privileges',
    'validate_registration_metadata_execute_grants',
    not has_function_privilege('public', 'public.algolens_validate_registration_metadata(jsonb)', 'EXECUTE')
      and not has_function_privilege('anon', 'public.algolens_validate_registration_metadata(jsonb)', 'EXECUTE')
      and not has_function_privilege('authenticated', 'public.algolens_validate_registration_metadata(jsonb)', 'EXECUTE')
      and has_function_privilege('service_role', 'public.algolens_validate_registration_metadata(jsonb)', 'EXECUTE')
  );

  perform test_harness.assert_true(
    'privileges',
    'before_user_created_execute_grants',
    not has_function_privilege('public', 'public.algolens_before_user_created(jsonb)', 'EXECUTE')
      and not has_function_privilege('anon', 'public.algolens_before_user_created(jsonb)', 'EXECUTE')
      and not has_function_privilege('authenticated', 'public.algolens_before_user_created(jsonb)', 'EXECUTE')
      and has_function_privilege('supabase_auth_admin', 'public.algolens_before_user_created(jsonb)', 'EXECUTE')
      and has_function_privilege('service_role', 'public.algolens_before_user_created(jsonb)', 'EXECUTE')
  );

  perform test_harness.assert_true(
    'privileges',
    'handle_new_user_revoked_from_clients',
    not has_function_privilege('public', 'public.algolens_handle_new_user()', 'EXECUTE')
      and not has_function_privilege('anon', 'public.algolens_handle_new_user()', 'EXECUTE')
      and not has_function_privilege('authenticated', 'public.algolens_handle_new_user()', 'EXECUTE')
  );

  perform test_harness.assert_true(
    'privileges',
    'verify_active_session_service_role_only',
    not has_function_privilege('public', 'public.algolens_verify_active_session(uuid, text)', 'EXECUTE')
      and not has_function_privilege('anon', 'public.algolens_verify_active_session(uuid, text)', 'EXECUTE')
      and not has_function_privilege('authenticated', 'public.algolens_verify_active_session(uuid, text)', 'EXECUTE')
      and has_function_privilege('service_role', 'public.algolens_verify_active_session(uuid, text)', 'EXECUTE')
  );

  perform test_harness.assert_true(
    'privileges',
    'requires_eligibility_attestation_service_role_only',
    not has_function_privilege('public', 'public.algolens_user_requires_eligibility_attestation(uuid)', 'EXECUTE')
      and not has_function_privilege('anon', 'public.algolens_user_requires_eligibility_attestation(uuid)', 'EXECUTE')
      and not has_function_privilege('authenticated', 'public.algolens_user_requires_eligibility_attestation(uuid)', 'EXECUTE')
      and has_function_privilege('service_role', 'public.algolens_user_requires_eligibility_attestation(uuid)', 'EXECUTE')
  );

  perform test_harness.assert_true(
    'privileges',
    'policy_rpcs_authenticated_only',
    not has_function_privilege('public', 'public.algolens_get_policy_acceptance_status()', 'EXECUTE')
      and not has_function_privilege('anon', 'public.algolens_get_policy_acceptance_status()', 'EXECUTE')
      and has_function_privilege('authenticated', 'public.algolens_get_policy_acceptance_status()', 'EXECUTE')
      and not has_function_privilege('public', 'public.algolens_record_policy_acceptances(boolean, text, boolean, text, boolean, text)', 'EXECUTE')
      and not has_function_privilege('anon', 'public.algolens_record_policy_acceptances(boolean, text, boolean, text, boolean, text)', 'EXECUTE')
      and has_function_privilege('authenticated', 'public.algolens_record_policy_acceptances(boolean, text, boolean, text, boolean, text)', 'EXECUTE')
  );

  -- Verify AS RESTRICTIVE policies on all 5 synced user tables (2 each: insert + update = 10)
  select count(*)
  into v_restrictive_count
  from pg_policies
  where schemaname = 'public'
    and tablename in (
      'profiles',
      'user_preferences',
      'user_algorithm_progress',
      'user_saved_algorithms',
      'user_learning_activity'
    )
    and permissive = 'RESTRICTIVE'
    and cmd in ('INSERT', 'UPDATE');

  perform test_harness.assert_true(
    'rls_policies',
    'restrictive_insert_update_policies_present_on_all_5_tables',
    v_restrictive_count = 10,
    format('restrictive_count=%s', v_restrictive_count)
  );

  -- Verify partial unique index for active account deletion claim
  perform test_harness.assert_true(
    'schema_indexes',
    'uq_account_deletion_one_active_claim_present',
    pg_get_indexdef(to_regclass('public.uq_account_deletion_one_active_claim'))
      ilike '%UNIQUE INDEX uq_account_deletion_one_active_claim%WHERE (deletion_started_at IS NOT NULL)%'
  );
end;
$$;

-- =============================================================================
-- 2. Server-Controlled Policy Versions
-- =============================================================================
do $$
declare
  v_terms text;
  v_privacy text;
  v_elig text;
  v_sqlstate text;
  v_count integer;
begin
  select current_version into v_terms from public.policy_versions where policy_type = 'terms';
  select current_version into v_privacy from public.policy_versions where policy_type = 'privacy';
  select current_version into v_elig from public.policy_versions where policy_type = 'eligibility_18_plus';

  perform test_harness.assert_true(
    'policy_versions',
    'seeded_policy_versions_present',
    v_terms = 'v5.0.1-2026-12-16'
      and v_privacy = 'v5.0.1-2026-12-16'
      and v_elig = 'v5.0.1-18plus-2026-12-16',
    format('terms=%s privacy=%s elig=%s', v_terms, v_privacy, v_elig)
  );

  insert into test_harness.vars (key, val)
  values
    ('terms_ver', v_terms),
    ('privacy_ver', v_privacy),
    ('elig_ver', v_elig);

  -- authenticated can SELECT policy_versions, cannot INSERT/UPDATE/DELETE
  set local role authenticated;
  select count(*) into v_count from public.policy_versions;
  perform test_harness.assert_true('policy_versions', 'authenticated_select_allowed', v_count = 3);

  v_sqlstate := null;
  begin
    insert into public.policy_versions (policy_type, current_version) values ('terms', 'forged');
  exception when others then
    v_sqlstate := sqlstate;
  end;
  perform test_harness.assert_true('policy_versions', 'authenticated_insert_denied', v_sqlstate = '42501', v_sqlstate);

  v_sqlstate := null;
  begin
    update public.policy_versions set current_version = 'forged' where policy_type = 'terms';
  exception when others then
    v_sqlstate := sqlstate;
  end;
  perform test_harness.assert_true('policy_versions', 'authenticated_update_denied', v_sqlstate = '42501', v_sqlstate);

  v_sqlstate := null;
  begin
    delete from public.policy_versions where policy_type = 'terms';
  exception when others then
    v_sqlstate := sqlstate;
  end;
  perform test_harness.assert_true('policy_versions', 'authenticated_delete_denied', v_sqlstate = '42501', v_sqlstate);
  reset role;

  -- anon cannot SELECT policy_versions
  set local role anon;
  v_sqlstate := null;
  begin
    perform count(*) from public.policy_versions;
  exception when others then
    v_sqlstate := sqlstate;
  end;
  perform test_harness.assert_true('policy_versions', 'anon_select_denied', v_sqlstate = '42501', v_sqlstate);
  reset role;
end;
$$;

-- =============================================================================
-- 3. Registration Metadata Validation (NULLs, JSON nulls, Missing, Wrong Types)
-- =============================================================================
do $$
declare
  v_terms text;
  v_privacy text;
  v_elig text;
  v_valid jsonb;
  v_res boolean;
begin
  select val into v_terms from test_harness.vars where key = 'terms_ver';
  select val into v_privacy from test_harness.vars where key = 'privacy_ver';
  select val into v_elig from test_harness.vars where key = 'elig_ver';

  v_valid := jsonb_build_object(
    'eligibility_confirmed', true,
    'eligibility_version', v_elig,
    'terms_accepted', true,
    'terms_version', v_terms,
    'privacy_acknowledged', true,
    'privacy_version', v_privacy
  );

  v_res := public.algolens_validate_registration_metadata(v_valid);
  perform test_harness.assert_true('metadata_validation', 'valid_metadata_returns_true', v_res is true);

  -- SQL NULL & JSON null & non-object top-level types (must return FALSE, never NULL)
  v_res := public.algolens_validate_registration_metadata(null::jsonb);
  perform test_harness.assert_true('metadata_validation', 'sql_null_returns_false_not_null', v_res is false);

  v_res := public.algolens_validate_registration_metadata('null'::jsonb);
  perform test_harness.assert_true('metadata_validation', 'json_null_returns_false', v_res is false);

  v_res := public.algolens_validate_registration_metadata('[]'::jsonb);
  perform test_harness.assert_true('metadata_validation', 'json_array_returns_false', v_res is false);

  v_res := public.algolens_validate_registration_metadata('"true"'::jsonb);
  perform test_harness.assert_true('metadata_validation', 'json_string_returns_false', v_res is false);

  v_res := public.algolens_validate_registration_metadata('123'::jsonb);
  perform test_harness.assert_true('metadata_validation', 'json_number_returns_false', v_res is false);

  v_res := public.algolens_validate_registration_metadata('true'::jsonb);
  perform test_harness.assert_true('metadata_validation', 'json_boolean_returns_false', v_res is false);

  v_res := public.algolens_validate_registration_metadata('{}'::jsonb);
  perform test_harness.assert_true('metadata_validation', 'empty_object_returns_false', v_res is false);

  -- Missing each required key
  perform test_harness.assert_true(
    'metadata_validation',
    'missing_eligibility_confirmed_false',
    public.algolens_validate_registration_metadata(v_valid - 'eligibility_confirmed') is false
  );
  perform test_harness.assert_true(
    'metadata_validation',
    'missing_terms_accepted_false',
    public.algolens_validate_registration_metadata(v_valid - 'terms_accepted') is false
  );
  perform test_harness.assert_true(
    'metadata_validation',
    'missing_privacy_acknowledged_false',
    public.algolens_validate_registration_metadata(v_valid - 'privacy_acknowledged') is false
  );
  perform test_harness.assert_true(
    'metadata_validation',
    'missing_eligibility_version_false',
    public.algolens_validate_registration_metadata(v_valid - 'eligibility_version') is false
  );
  perform test_harness.assert_true(
    'metadata_validation',
    'missing_terms_version_false',
    public.algolens_validate_registration_metadata(v_valid - 'terms_version') is false
  );
  perform test_harness.assert_true(
    'metadata_validation',
    'missing_privacy_version_false',
    public.algolens_validate_registration_metadata(v_valid - 'privacy_version') is false
  );

  -- JSON null values for each key
  perform test_harness.assert_true(
    'metadata_validation',
    'json_null_boolean_fields_false',
    public.algolens_validate_registration_metadata(v_valid || '{"eligibility_confirmed": null}'::jsonb) is false
      and public.algolens_validate_registration_metadata(v_valid || '{"terms_accepted": null}'::jsonb) is false
      and public.algolens_validate_registration_metadata(v_valid || '{"privacy_acknowledged": null}'::jsonb) is false
  );
  perform test_harness.assert_true(
    'metadata_validation',
    'json_null_version_fields_false',
    public.algolens_validate_registration_metadata(v_valid || '{"eligibility_version": null}'::jsonb) is false
      and public.algolens_validate_registration_metadata(v_valid || '{"terms_version": null}'::jsonb) is false
      and public.algolens_validate_registration_metadata(v_valid || '{"privacy_version": null}'::jsonb) is false
  );

  -- Boolean false values
  perform test_harness.assert_true(
    'metadata_validation',
    'boolean_false_values_rejected',
    public.algolens_validate_registration_metadata(v_valid || '{"eligibility_confirmed": false}'::jsonb) is false
      and public.algolens_validate_registration_metadata(v_valid || '{"terms_accepted": false}'::jsonb) is false
      and public.algolens_validate_registration_metadata(v_valid || '{"privacy_acknowledged": false}'::jsonb) is false
  );

  -- Invalid data types for boolean flags (string "true", number 1, object, array)
  perform test_harness.assert_true(
    'metadata_validation',
    'invalid_types_for_boolean_flags_rejected_without_error',
    public.algolens_validate_registration_metadata(v_valid || '{"eligibility_confirmed": "true"}'::jsonb) is false
      and public.algolens_validate_registration_metadata(v_valid || '{"terms_accepted": 1}'::jsonb) is false
      and public.algolens_validate_registration_metadata(v_valid || '{"privacy_acknowledged": {}}'::jsonb) is false
      and public.algolens_validate_registration_metadata(v_valid || '{"eligibility_confirmed": [true]}'::jsonb) is false
  );

  -- Invalid data types for version fields (number, boolean, array, object)
  perform test_harness.assert_true(
    'metadata_validation',
    'invalid_types_for_version_fields_rejected',
    public.algolens_validate_registration_metadata(v_valid || '{"terms_version": 501}'::jsonb) is false
      and public.algolens_validate_registration_metadata(v_valid || '{"privacy_version": true}'::jsonb) is false
      and public.algolens_validate_registration_metadata(v_valid || '{"eligibility_version": ["v5.0.1"]}'::jsonb) is false
      and public.algolens_validate_registration_metadata(v_valid || '{"terms_version": {}}'::jsonb) is false
  );

  -- Outdated / mismatched version strings
  perform test_harness.assert_true(
    'metadata_validation',
    'outdated_versions_rejected',
    public.algolens_validate_registration_metadata(v_valid || '{"terms_version": "v5.0.0"}'::jsonb) is false
      and public.algolens_validate_registration_metadata(v_valid || '{"privacy_version": "v5.0.0"}'::jsonb) is false
      and public.algolens_validate_registration_metadata(v_valid || '{"eligibility_version": "v5.0.0"}'::jsonb) is false
  );
end;
$$;

-- =============================================================================
-- 4. Before User Created Hook Acceptance & Rejection (as supabase_auth_admin)
-- =============================================================================
do $$
declare
  v_terms text;
  v_privacy text;
  v_elig text;
  v_valid_meta jsonb;
  v_res jsonb;
  v_sqlstate text;
begin
  select val into v_terms from test_harness.vars where key = 'terms_ver';
  select val into v_privacy from test_harness.vars where key = 'privacy_ver';
  select val into v_elig from test_harness.vars where key = 'elig_ver';

  v_valid_meta := jsonb_build_object(
    'display_name', 'Synthetic Adult',
    'eligibility_confirmed', true,
    'eligibility_version', v_elig,
    'terms_accepted', true,
    'terms_version', v_terms,
    'privacy_acknowledged', true,
    'privacy_version', v_privacy
  );

  set local role supabase_auth_admin;

  -- Valid email-only signup payload -> '{}'
  v_res := public.algolens_before_user_created(
    jsonb_build_object(
      'user', jsonb_build_object(
        'email', 'hook-valid@algolens-test.invalid',
        'phone', '',
        'is_anonymous', false,
        'user_metadata', v_valid_meta
      )
    )
  );
  perform test_harness.assert_true(
    'auth_hook',
    'valid_email_signup_accepted',
    v_res = '{}'::jsonb,
    v_res::text
  );

  -- SQL NULL & non-object events
  v_res := public.algolens_before_user_created(null::jsonb);
  perform test_harness.assert_true(
    'auth_hook',
    'sql_null_event_rejected_400',
    (v_res -> 'error' ->> 'http_code')::int = 400,
    v_res::text
  );

  v_res := public.algolens_before_user_created('null'::jsonb);
  perform test_harness.assert_true(
    'auth_hook',
    'json_null_event_rejected_400',
    (v_res -> 'error' ->> 'http_code')::int = 400,
    v_res::text
  );

  -- Missing / non-object use
  v_res := public.algolens_before_user_created('{"user": null}'::jsonb);
  perform test_harness.assert_true(
    'auth_hook',
    'missing_user_object_rejected_400',
    (v_res -> 'error' ->> 'http_code')::int = 400,
    v_res::text
  );

  -- Anonymous user rejected even with valid metadata
  v_res := public.algolens_before_user_created(
    jsonb_build_object(
      'user', jsonb_build_object(
        'email', 'anon@algolens-test.invalid',
        'is_anonymous', true,
        'user_metadata', v_valid_meta
      )
    )
  );
  perform test_harness.assert_true(
    'auth_hook',
    'anonymous_user_rejected_400',
    (v_res -> 'error' ->> 'http_code')::int = 400
      and (v_res -> 'error' ->> 'message') = 'Anonymous registration is disabled.',
    v_res::text
  );

  -- Missing / blank email rejected
  v_res := public.algolens_before_user_created(
    jsonb_build_object(
      'user', jsonb_build_object(
        'email', '   ',
        'user_metadata', v_valid_meta
      )
    )
  );
  perform test_harness.assert_true(
    'auth_hook',
    'blank_email_rejected_400',
    (v_res -> 'error' ->> 'http_code')::int = 400,
    v_res::text
  );

  -- Phone registration rejected even when email is present
  v_res := public.algolens_before_user_created(
    jsonb_build_object(
      'user', jsonb_build_object(
        'email', 'phone@algolens-test.invalid',
        'phone', '+15550100',
        'user_metadata', v_valid_meta
      )
    )
  );
  perform test_harness.assert_true(
    'auth_hook',
    'phone_signup_rejected_400',
    (v_res -> 'error' ->> 'http_code')::int = 400,
    v_res::text
  );

  -- Missing / null / invalid user_metadata rejected
  v_res := public.algolens_before_user_created(
    jsonb_build_object(
      'user', jsonb_build_object(
        'email', 'nometa@algolens-test.invalid'
      )
    )
  );
  perform test_harness.assert_true(
    'auth_hook',
    'missing_user_metadata_rejected_400',
    (v_res -> 'error' ->> 'http_code')::int = 400,
    v_res::text
  );

  v_res := public.algolens_before_user_created(
    jsonb_build_object(
      'user', jsonb_build_object(
        'email', 'nullmeta@algolens-test.invalid',
        'user_metadata', null
      )
    )
  );
  perform test_harness.assert_true(
    'auth_hook',
    'json_null_user_metadata_rejected_400',
    (v_res -> 'error' ->> 'http_code')::int = 400,
    v_res::text
  );

  v_res := public.algolens_before_user_created(
    jsonb_build_object(
      'user', jsonb_build_object(
        'email', 'badmeta@algolens-test.invalid',
        'user_metadata', v_valid_meta || '{"eligibility_confirmed": "true"}'::jsonb
      )
    )
  );
  perform test_harness.assert_true(
    'auth_hook',
    'invalid_metadata_rejected_400',
    (v_res -> 'error' ->> 'http_code')::int = 400,
    v_res::text
  );

  reset role;

  -- authenticated and anon cannot invoke hook directly
  set local role authenticated;
  v_sqlstate := null;
  begin
    perform public.algolens_before_user_created('{}'::jsonb);
  exception when others then
    v_sqlstate := sqlstate;
  end;
  perform test_harness.assert_true('auth_hook', 'authenticated_cannot_execute_hook', v_sqlstate = '42501', v_sqlstate);
  reset role;

  set local role anon;
  v_sqlstate := null;
  begin
    perform public.algolens_before_user_created('{}'::jsonb);
  exception when others then
    v_sqlstate := sqlstate;
  end;
  perform test_harness.assert_true('auth_hook', 'anon_cannot_execute_hook', v_sqlstate = '42501', v_sqlstate);
  reset role;
end;
$$;

-- =============================================================================
-- 5. Profile Creation Triggers & Synthetic Account Provisioning
-- =============================================================================
do $$
declare
  v_terms text;
  v_privacy text;
  v_elig text;
  v_user_a uuid := gen_random_uuid();
  v_user_b uuid := gen_random_uuid();
  v_user_u uuid := gen_random_uuid();
  v_user_e uuid := gen_random_uuid();
  v_user_d uuid := gen_random_uuid();
  v_user_anon uuid := gen_random_uuid();
  v_meta_a jsonb;
  v_meta_long jsonb;
  v_prof_a record;
  v_prof_b record;
  v_prof_e record;
  v_acc_a_cnt integer;
  v_acc_e_cnt integer;
  v_tx_now timestamptz := now();
begin
  select val into v_terms from test_harness.vars where key = 'terms_ver';
  select val into v_privacy from test_harness.vars where key = 'privacy_ver';
  select val into v_elig from test_harness.vars where key = 'elig_ver';

  insert into test_harness.vars (key, val)
  values
    ('user_a', v_user_a::text),
    ('user_b', v_user_b::text),
    ('user_u', v_user_u::text),
    ('user_e', v_user_e::text),
    ('user_d', v_user_d::text),
    ('user_anon', v_user_anon::text);

  v_meta_a := jsonb_build_object(
    'display_name', '   Alice Tester   ',
    'eligibility_confirmed', true,
    'eligibility_version', v_elig,
    'terms_accepted', true,
    'terms_version', v_terms,
    'privacy_acknowledged', true,
    'privacy_version', v_privacy
  );

  v_meta_long := v_meta_a || jsonb_build_object('display_name', repeat('B', 120));

  -- User A: confirmed new 18+ account
  insert into auth.users (id, email, raw_user_meta_data, email_confirmed_at, created_at)
  values (v_user_a, 'user-a@algolens-test.invalid', v_meta_a, v_tx_now, v_tx_now);

  -- User B: confirmed new 18+ account (long display_name truncation check)
  insert into auth.users (id, email, raw_user_meta_data, email_confirmed_at, created_at)
  values (v_user_b, 'user-b@algolens-test.invalid', v_meta_long, v_tx_now, v_tx_now);

  -- User U: unconfirmed new account
  insert into auth.users (id, email, raw_user_meta_data, email_confirmed_at, created_at)
  values (v_user_u, 'user-u@algolens-test.invalid', v_meta_a, null, v_tx_now);

  -- User E: pre-migration existing account (created 30 days before effective_at, no policy metadata)
  insert into auth.users (id, email, raw_user_meta_data, email_confirmed_at, created_at)
  values (
    v_user_e,
    'user-e@algolens-test.invalid',
    '{}'::jsonb,
    v_tx_now - interval '30 days',
    v_tx_now - interval '30 days'
  );

  -- User D: soft-deleted account
  insert into auth.users (id, email, raw_user_meta_data, email_confirmed_at, deleted_at, created_at)
  values (v_user_d, 'user-d@algolens-test.invalid', v_meta_a, v_tx_now, v_tx_now, v_tx_now);

  -- User Anon: anonymous flag true
  insert into auth.users (id, email, raw_user_meta_data, email_confirmed_at, is_anonymous, created_at)
  values (v_user_anon, 'user-anon@algolens-test.invalid', v_meta_a, v_tx_now, true, v_tx_now);

  -- Check profiles created by trigge
  select * into v_prof_a from public.profiles where id = v_user_a;
  select * into v_prof_b from public.profiles where id = v_user_b;
  select * into v_prof_e from public.profiles where id = v_user_e;

  perform test_harness.assert_true(
    'triggers',
    'profile_created_with_trimmed_display_name',
    v_prof_a.id = v_user_a and v_prof_a.display_name = 'Alice Tester'
  );

  perform test_harness.assert_true(
    'triggers',
    'profile_display_name_truncated_to_80_chars',
    char_length(v_prof_b.display_name) = 80
  );

  perform test_harness.assert_true(
    'triggers',
    'pre_migration_user_profile_created_empty_display_name',
    v_prof_e.id = v_user_e and v_prof_e.display_name = ''
  );

  -- Check signup policy acceptances created for User A (3 rows, source='signup', server timestamp)
  select count(*)
  into v_acc_a_cnt
  from public.user_policy_acceptances
  where user_id = v_user_a
    and source = 'signup'
    and accepted_at >= v_tx_now
    and policy_type in ('terms', 'privacy', 'eligibility_18_plus');

  perform test_harness.assert_true(
    'triggers',
    'signup_trigger_records_3_policy_acceptances_with_signup_source',
    v_acc_a_cnt = 3,
    format('count=%s', v_acc_a_cnt)
  );

  -- Pre-migration User E must NOT receive fabricated acceptance rows
  select count(*) into v_acc_e_cnt from public.user_policy_acceptances where user_id = v_user_e;
  perform test_harness.assert_true(
    'triggers',
    'pre_migration_user_receives_zero_fabricated_acceptances',
    v_acc_e_cnt = 0,
    format('count=%s', v_acc_e_cnt)
  );

  -- Seed a historical updated_at via INSERT (not UPDATE) because trg_profiles_updated_at
  -- is a BEFORE UPDATE trigger that unconditionally overwrites updated_at := now().
  -- Sleep briefly before the next DO block so the UPDATE also runs in a later transaction.
  delete from public.profiles where id = v_user_a;
  insert into public.profiles (id, display_name, created_at, updated_at)
  values (v_user_a, 'Alice Tester', v_tx_now - interval '1 hour', v_tx_now - interval '1 hour');
  perform pg_sleep(0.02);
end;
$$;

-- Separate transaction for trg_profiles_updated_at so now() advances beyond Section 5
do $$
declare
  v_user_a uuid := (select val::uuid from test_harness.vars where key = 'user_a');
  v_before_upd timestamptz;
  v_after_upd timestamptz;
begin
  select updated_at into v_before_upd from public.profiles where id = v_user_a;
  update public.profiles set display_name = 'Alice Triggered' where id = v_user_a;
  select updated_at into v_after_upd from public.profiles where id = v_user_a;

  perform test_harness.assert_true(
    'triggers',
    'trg_profiles_updated_at_advances_timestamp',
    v_after_upd > v_before_upd and v_after_upd = now(),
    format('before=%s after=%s tx_now=%s', v_before_upd, v_after_upd, now())
  );
  update public.profiles set display_name = 'Alice Tester' where id = v_user_a;
end;
$$;

-- =============================================================================
-- 6. Email Confirmation, Soft-Delete & Anonymous Account Gate Verification
-- =============================================================================
do $$
declare
  v_user_u uuid := (select val::uuid from test_harness.vars where key = 'user_u');
  v_user_d uuid := (select val::uuid from test_harness.vars where key = 'user_d');
  v_user_anon uuid := (select val::uuid from test_harness.vars where key = 'user_anon');
  v_terms text := (select val from test_harness.vars where key = 'terms_ver');
  v_privacy text := (select val from test_harness.vars where key = 'privacy_ver');
  v_elig text := (select val from test_harness.vars where key = 'elig_ver');
  v_status jsonb;
  v_sqlstate text;
  v_rows integer;
begin
  -- Unconfirmed User U
  perform set_config('request.jwt.claim.sub', v_user_u::text, true);
  set local role authenticated;

  perform test_harness.assert_true(
    'email_confirmation',
    'unconfirmed_user_has_current_policy_acceptances_is_false',
    public.algolens_user_has_current_policy_acceptances(v_user_u) is false
  );

  v_status := public.algolens_get_policy_acceptance_status();
  perform test_harness.assert_true(
    'email_confirmation',
    'unconfirmed_user_status_not_satisfied',
    (v_status ->> 'satisfied')::boolean is false
  );

  v_sqlstate := null;
  begin
    perform public.algolens_record_policy_acceptances(true, v_terms, true, v_privacy, true, v_elig);
  exception when others then
    v_sqlstate := sqlstate;
  end;
  perform test_harness.assert_true(
    'email_confirmation',
    'unconfirmed_user_rpc_rejected_42501',
    v_sqlstate = '42501',
    v_sqlstate
  );

  v_sqlstate := null;
  begin
    insert into public.user_preferences (user_id, theme) values (v_user_u, 'light');
  exception when others then
    v_sqlstate := sqlstate;
  end;
  perform test_harness.assert_true(
    'email_confirmation',
    'unconfirmed_user_sync_insert_blocked_by_rls',
    v_sqlstate = '42501',
    v_sqlstate
  );

  update public.profiles set display_name = 'ShouldNotUpdate' where id = v_user_u;
  get diagnostics v_rows = row_count;
  perform test_harness.assert_true(
    'email_confirmation',
    'unconfirmed_user_profile_update_blocked_by_rls',
    v_rows = 0,
    format('rows=%s', v_rows)
  );

  -- SELECT and DELETE remain preserved even when policy acceptance/confirmation is unsatisfied
  select count(*) into v_rows from public.profiles where id = v_user_u;
  perform test_harness.assert_true(
    'email_confirmation',
    'unconfirmed_user_profile_select_preserved',
    v_rows = 1
  );

  delete from public.profiles where id = v_user_u;
  get diagnostics v_rows = row_count;
  perform test_harness.assert_true(
    'email_confirmation',
    'unconfirmed_user_profile_delete_preserved',
    v_rows = 1
  );

  v_sqlstate := null;
  begin
    insert into storage.objects (bucket_id, name, owner)
    values ('avatars', v_user_u::text || '/avatar.png', v_user_u);
  exception when others then
    v_sqlstate := sqlstate;
  end;
  perform test_harness.assert_true(
    'email_confirmation',
    'unconfirmed_user_avatar_insert_blocked',
    v_sqlstate = '42501',
    v_sqlstate
  );
  reset role;

  -- Soft-deleted User D
  perform set_config('request.jwt.claim.sub', v_user_d::text, true);
  set local role authenticated;
  perform test_harness.assert_true(
    'account_state_guards',
    'soft_deleted_user_policy_helper_false',
    public.algolens_user_has_current_policy_acceptances(v_user_d) is false
  );
  reset role;

  -- Anonymous User Anon
  perform set_config('request.jwt.claim.sub', v_user_anon::text, true);
  set local role authenticated;
  perform test_harness.assert_true(
    'account_state_guards',
    'anonymous_auth_user_policy_helper_false',
    public.algolens_user_has_current_policy_acceptances(v_user_anon) is false
  );
  reset role;
  perform set_config('request.jwt.claim.sub', '', true);
end;
$$;

-- =============================================================================
-- 7. Policy Acceptance RPCs, Server-Generated Timestamps & Sources, Idempotency
-- =============================================================================
do $$
declare
  v_user_a uuid := (select val::uuid from test_harness.vars where key = 'user_a');
  v_terms text := (select val from test_harness.vars where key = 'terms_ver');
  v_privacy text := (select val from test_harness.vars where key = 'privacy_ver');
  v_elig text := (select val from test_harness.vars where key = 'elig_ver');
  v_status jsonb;
  v_sqlstate text;
  v_count integer;
  v_orig_ts timestamptz;
  v_after_ts timestamptz;
  v_new_terms_ts timestamptz;
  v_new_terms_source text;
  v_tx_start timestamptz := now();
begin
  -- Unauthenticated RPC call (NULL auth.uid()) must fail 42501
  perform set_config('request.jwt.claim.sub', '', true);
  set local role authenticated;
  v_sqlstate := null;
  begin
    perform public.algolens_get_policy_acceptance_status();
  exception when others then
    v_sqlstate := sqlstate;
  end;
  perform test_harness.assert_true('policy_rpcs', 'unauthenticated_status_rpc_denied_42501', v_sqlstate = '42501', v_sqlstate);

  v_sqlstate := null;
  begin
    perform public.algolens_record_policy_acceptances(true, v_terms, true, v_privacy, true, v_elig);
  exception when others then
    v_sqlstate := sqlstate;
  end;
  perform test_harness.assert_true('policy_rpcs', 'unauthenticated_record_rpc_denied_42501', v_sqlstate = '42501', v_sqlstate);
  reset role;

  -- Authenticated User A checks status
  perform set_config('request.jwt.claim.sub', v_user_a::text, true);
  set local role authenticated;

  v_status := public.algolens_get_policy_acceptance_status();
  perform test_harness.assert_true(
    'policy_rpcs',
    'user_a_status_satisfied_with_3_signup_acceptances',
    (v_status ->> 'satisfied')::boolean is true
      and (v_status ->> 'eligibilityRequired')::boolean is true
      and (v_status ->> 'existingAccountEligibilityPending')::boolean is false
      and jsonb_array_length(v_status -> 'acceptances') = 3,
    v_status::text
  );

  -- Record original accepted_at for User A terms
  select accepted_at into v_orig_ts
  from public.user_policy_acceptances
  where user_id = v_user_a and policy_type = 'terms' and policy_version = v_terms;

  -- Idempotent re-invocation preserves existing rows and 'signup' source (no duplicates)
  v_status := public.algolens_record_policy_acceptances(true, v_terms, true, v_privacy, true, v_elig);
  select count(*), min(accepted_at)
  into v_count, v_after_ts
  from public.user_policy_acceptances
  where user_id = v_user_a and policy_type = 'terms' and policy_version = v_terms;

  perform test_harness.assert_true(
    'policy_rpcs',
    'idempotent_rpc_prevents_duplicates_and_preserves_signup_source',
    v_count = 1
      and v_after_ts = v_orig_ts
      and jsonb_array_length(v_status -> 'acceptances') = 3
      and coalesce(
        (select bool_and((elem ->> 'source') = 'signup')
         from jsonb_array_elements(v_status -> 'acceptances') as elem),
        false
      )
  );

  -- Reject SQL NULL / false / outdated policy versions in RPC
  v_sqlstate := null;
  begin
    perform public.algolens_record_policy_acceptances(null, v_terms, true, v_privacy, true, v_elig);
  exception when others then
    v_sqlstate := sqlstate;
  end;
  perform test_harness.assert_true('policy_rpcs', 'rpc_rejects_null_terms_accepted', v_sqlstate = '22023', v_sqlstate);

  v_sqlstate := null;
  begin
    perform public.algolens_record_policy_acceptances(true, v_terms, false, v_privacy, true, v_elig);
  exception when others then
    v_sqlstate := sqlstate;
  end;
  perform test_harness.assert_true('policy_rpcs', 'rpc_rejects_false_privacy_ack', v_sqlstate = '22023', v_sqlstate);

  v_sqlstate := null;
  begin
    perform public.algolens_record_policy_acceptances(true, v_terms, true, v_privacy, null, v_elig);
  exception when others then
    v_sqlstate := sqlstate;
  end;
  perform test_harness.assert_true('policy_rpcs', 'rpc_rejects_null_eligibility_for_new_user', v_sqlstate = '22023', v_sqlstate);

  v_sqlstate := null;
  begin
    perform public.algolens_record_policy_acceptances(true, 'outdated-terms', true, v_privacy, true, v_elig);
  exception when others then
    v_sqlstate := sqlstate;
  end;
  perform test_harness.assert_true('policy_rpcs', 'rpc_rejects_outdated_terms_version', v_sqlstate = '22023', v_sqlstate);

  -- Direct client writes to user_policy_acceptances must be denied (prevents forging source or accepted_at)
  v_sqlstate := null;
  begin
    insert into public.user_policy_acceptances (user_id, policy_type, policy_version, accepted_at, source)
    values (v_user_a, 'terms', 'forged', '2020-01-01T00:00:00Z', 'signup');
  exception when others then
    v_sqlstate := sqlstate;
  end;
  perform test_harness.assert_true('policy_rpcs', 'direct_client_insert_policy_acceptances_denied', v_sqlstate = '42501', v_sqlstate);

  v_sqlstate := null;
  begin
    update public.user_policy_acceptances set accepted_at = '2020-01-01T00:00:00Z' where user_id = v_user_a;
  exception when others then
    v_sqlstate := sqlstate;
  end;
  perform test_harness.assert_true('policy_rpcs', 'direct_client_update_policy_acceptances_denied', v_sqlstate = '42501', v_sqlstate);

  v_sqlstate := null;
  begin
    delete from public.user_policy_acceptances where user_id = v_user_a;
  exception when others then
    v_sqlstate := sqlstate;
  end;
  perform test_harness.assert_true('policy_rpcs', 'direct_client_delete_policy_acceptances_denied', v_sqlstate = '42501', v_sqlstate);
  reset role;

  -- Duplicate-record prevention at table unique constraint level
  v_sqlstate := null;
  begin
    insert into public.user_policy_acceptances (user_id, policy_type, policy_version, source)
    values (v_user_a, 'terms', v_terms, 'policy_update');
  exception when others then
    v_sqlstate := sqlstate;
  end;
  perform test_harness.assert_true('policy_rpcs', 'unique_constraint_prevents_duplicate_policy_row', v_sqlstate = '23505', v_sqlstate);

  -- Simulate material Terms policy version bump to verify server-determined 'policy_update' source
  update public.policy_versions set current_version = 'v5.0.2-terms-test' where policy_type = 'terms';

  perform set_config('request.jwt.claim.sub', v_user_a::text, true);
  set local role authenticated;

  perform test_harness.assert_true(
    'policy_rpcs',
    'version_bump_invalidates_prior_acceptance_until_reaccepted',
    public.algolens_user_has_current_policy_acceptances(v_user_a) is false
  );

  v_sqlstate := null;
  begin
    insert into public.user_preferences (user_id, theme) values (v_user_a, 'light');
  exception when others then
    v_sqlstate := sqlstate;
  end;
  perform test_harness.assert_true('policy_rpcs', 'version_bump_blocks_sync_insert_until_reaccepted', v_sqlstate = '42501', v_sqlstate);

  v_status := public.algolens_record_policy_acceptances(
    true, 'v5.0.2-terms-test', true, v_privacy, true, v_elig
  );
  perform test_harness.assert_true(
    'policy_rpcs',
    'user_a_reaccepts_new_terms_version',
    (v_status ->> 'satisfied')::boolean is true
      and jsonb_array_length(v_status -> 'acceptances') = 4
  );

  select accepted_at, source
  into v_new_terms_ts, v_new_terms_source
  from public.user_policy_acceptances
  where user_id = v_user_a and policy_type = 'terms' and policy_version = 'v5.0.2-terms-test';

  perform test_harness.assert_true(
    'policy_rpcs',
    'server_determines_policy_update_source_and_server_timestamp',
    v_new_terms_source = 'policy_update'
      and v_new_terms_ts >= v_tx_start
      and v_new_terms_ts <= clock_timestamp(),
    format('source=%s ts=%s', v_new_terms_source, v_new_terms_ts)
  );
  reset role;

  -- Restore original Terms version for subsequent checks and remove test bump row for cleanliness
  delete from public.user_policy_acceptances
  where user_id = v_user_a and policy_type = 'terms' and policy_version = 'v5.0.2-terms-test';
  update public.policy_versions set current_version = v_terms where policy_type = 'terms';
  perform set_config('request.jwt.claim.sub', '', true);
end;
$$;

-- =============================================================================
-- 8. Existing-Account Compatibility & Non-Fabrication of Adult Status
-- =============================================================================
do $$
declare
  v_user_e uuid := (select val::uuid from test_harness.vars where key = 'user_e');
  v_terms text := (select val from test_harness.vars where key = 'terms_ver');
  v_privacy text := (select val from test_harness.vars where key = 'privacy_ver');
  v_status jsonb;
  v_sqlstate text;
  v_elig_rows integer;
  v_terms_source text;
  v_privacy_source text;
begin
  -- Verify service_role sees eligibility attestation required for new User A and NOT required for pre-migration User E
  set local role service_role;
  perform test_harness.assert_true(
    'existing_accounts',
    'new_user_requires_eligibility_attestation',
    public.algolens_user_requires_eligibility_attestation((select val::uuid from test_harness.vars where key = 'user_a')) is true
  );
  perform test_harness.assert_true(
    'existing_accounts',
    'pre_migration_account_does_not_require_eligibility_attestation',
    public.algolens_user_requires_eligibility_attestation(v_user_e) is false
  );
  reset role;

  perform set_config('request.jwt.claim.sub', v_user_e::text, true);
  set local role authenticated;

  v_status := public.algolens_get_policy_acceptance_status();
  perform test_harness.assert_true(
    'existing_accounts',
    'pre_migration_status_flags_transition_explicitly_pending',
    (v_status ->> 'satisfied')::boolean is false
      and (v_status ->> 'eligibilityRequired')::boolean is false
      and (v_status ->> 'existingAccountEligibilityPending')::boolean is true
      and jsonb_array_length(v_status -> 'acceptances') = 0,
    v_status::text
  );

  -- Sync write blocked prior to Terms & Privacy acknowledgment
  v_sqlstate := null;
  begin
    insert into public.user_preferences (user_id, theme) values (v_user_e, 'light');
  exception when others then
    v_sqlstate := sqlstate;
  end;
  perform test_harness.assert_true(
    'existing_accounts',
    'pre_migration_sync_blocked_before_terms_privacy_ack',
    v_sqlstate = '42501',
    v_sqlstate
  );

  -- Record ONLY Terms & Privacy with NULL 18+ parameters (no forced/fabricated adult attestation)
  v_status := public.algolens_record_policy_acceptances(
    true, v_terms, true, v_privacy, null, null
  );
  perform test_harness.assert_true(
    'existing_accounts',
    'existing_account_acknowledgment_succeeds_without_18plus_attestation',
    (v_status ->> 'satisfied')::boolean is true
      and (v_status ->> 'eligibilityRequired')::boolean is false
      and (v_status ->> 'existingAccountEligibilityPending')::boolean is true
      and jsonb_array_length(v_status -> 'acceptances') = 2,
    v_status::text
  );

  select count(*) into v_elig_rows
  from public.user_policy_acceptances
  where user_id = v_user_e and policy_type = 'eligibility_18_plus';

  select source into v_terms_source
  from public.user_policy_acceptances
  where user_id = v_user_e and policy_type = 'terms';

  select source into v_privacy_source
  from public.user_policy_acceptances
  where user_id = v_user_e and policy_type = 'privacy';

  perform test_harness.assert_true(
    'existing_accounts',
    'existing_account_source_is_existing_account_acknowledgment_and_zero_18plus_rows',
    v_elig_rows = 0
      and v_terms_source = 'existing_account_acknowledgment'
      and v_privacy_source = 'existing_account_acknowledgment'
  );

  -- Sync write succeeds for User E after Terms & Privacy acknowledgment
  insert into public.user_preferences (user_id, theme) values (v_user_e, 'dark');
  perform test_harness.assert_true(
    'existing_accounts',
    'existing_account_sync_works_after_terms_privacy_ack',
    exists (select 1 from public.user_preferences where user_id = v_user_e and theme = 'dark')
  );

  reset role;

  -- Subsequent material Terms bump for pre-migration User E still does not force 18+ attestation
  update public.policy_versions set current_version = 'v5.0.2-terms-existing-test' where policy_type = 'terms';

  set local role service_role;
  perform test_harness.assert_true(
    'existing_accounts',
    'pre_migration_account_still_exempt_from_18plus_on_policy_update',
    public.algolens_user_requires_eligibility_attestation(v_user_e) is false
  );
  reset role;

  set local role authenticated;
  v_status := public.algolens_record_policy_acceptances(
    true, 'v5.0.2-terms-existing-test', true, v_privacy, null, null
  );
  select count(*) into v_elig_rows
  from public.user_policy_acceptances
  where user_id = v_user_e and policy_type = 'eligibility_18_plus';

  select source into v_terms_source
  from public.user_policy_acceptances
  where user_id = v_user_e and policy_type = 'terms' and policy_version = 'v5.0.2-terms-existing-test';

  perform test_harness.assert_true(
    'existing_accounts',
    'pre_migration_policy_update_records_policy_update_source_and_zero_18plus',
    (v_status ->> 'satisfied')::boolean is true
      and (v_status ->> 'existingAccountEligibilityPending')::boolean is true
      and v_elig_rows = 0
      and v_terms_source = 'policy_update'
  );
  reset role;

  delete from public.user_policy_acceptances
  where user_id = v_user_e and policy_type = 'terms' and policy_version = 'v5.0.2-terms-existing-test';
  update public.policy_versions set current_version = v_terms where policy_type = 'terms';

  perform set_config('request.jwt.claim.sub', '', true);
end;
$$;

-- =============================================================================
-- 9. Actual RLS Enforcement Under Nonprivileged Roles & Cross-Account Isolation
-- =============================================================================
do $$
declare
  v_user_a uuid := (select val::uuid from test_harness.vars where key = 'user_a');
  v_user_b uuid := (select val::uuid from test_harness.vars where key = 'user_b');
  v_sqlstate text;
  v_rows integer;
  v_tbl text;
begin
  -- Verify anon is denied SELECT/INSERT/UPDATE/DELETE on all 8 public tables
  set local role anon;
  foreach v_tbl in array array[
    'profiles',
    'user_preferences',
    'user_algorithm_progress',
    'user_saved_algorithms',
    'user_learning_activity',
    'account_deletion_challenges',
    'policy_versions',
    'user_policy_acceptances'
  ] loop
    v_sqlstate := null;
    begin
      execute format('select count(*) from public.%I', v_tbl);
    exception when others then
      v_sqlstate := sqlstate;
    end;
    perform test_harness.assert_true('rls_anon', format('anon_select_denied_%s', v_tbl), v_sqlstate = '42501', v_sqlstate);
  end loop;

  -- anon storage.objects avatars select returns 0 rows
  select count(*) into v_rows from storage.objects where bucket_id = 'avatars';
  perform test_harness.assert_true('rls_anon', 'anon_avatars_select_empty', v_rows = 0);
  reset role;

  -- User A populates all 5 synced tables + verifies forged-ownership rejection
  perform set_config('request.jwt.claim.sub', v_user_a::text, true);
  set local role authenticated;

  insert into public.user_preferences (user_id, theme) values (v_user_a, 'light');
  insert into public.user_algorithm_progress (user_id, algorithm_id, status)
    values (v_user_a, 'bubble-sort', 'completed');
  insert into public.user_saved_algorithms (user_id, algorithm_id)
    values (v_user_a, 'dijkstra');
  insert into public.user_learning_activity (user_id, event_id, algorithm_id, activity_type)
    values (v_user_a, 'evt-a-1', 'bubble-sort', 'algorithm_run');

  -- Direct access to account_deletion_challenges denied to authenticated
  v_sqlstate := null;
  begin
    perform count(*) from public.account_deletion_challenges;
  exception when others then
    v_sqlstate := sqlstate;
  end;
  perform test_harness.assert_true('rls_auth', 'auth_select_deletion_challenges_denied', v_sqlstate = '42501', v_sqlstate);

  -- Forged INSERT for User B rejected on all 5 tables
  v_sqlstate := null;
  begin
    insert into public.profiles (id, display_name) values (v_user_b, 'Forged');
  exception when others then v_sqlstate := sqlstate; end;
  perform test_harness.assert_true('rls_auth', 'forged_insert_profiles_rejected', v_sqlstate = '42501', v_sqlstate);

  v_sqlstate := null;
  begin
    insert into public.user_preferences (user_id, theme) values (v_user_b, 'dark');
  exception when others then v_sqlstate := sqlstate; end;
  perform test_harness.assert_true('rls_auth', 'forged_insert_user_preferences_rejected', v_sqlstate = '42501', v_sqlstate);

  v_sqlstate := null;
  begin
    insert into public.user_algorithm_progress (user_id, algorithm_id, status)
      values (v_user_b, 'merge-sort', 'planned');
  exception when others then v_sqlstate := sqlstate; end;
  perform test_harness.assert_true('rls_auth', 'forged_insert_user_algorithm_progress_rejected', v_sqlstate = '42501', v_sqlstate);

  v_sqlstate := null;
  begin
    insert into public.user_saved_algorithms (user_id, algorithm_id) values (v_user_b, 'merge-sort');
  exception when others then v_sqlstate := sqlstate; end;
  perform test_harness.assert_true('rls_auth', 'forged_insert_user_saved_algorithms_rejected', v_sqlstate = '42501', v_sqlstate);

  v_sqlstate := null;
  begin
    insert into public.user_learning_activity (user_id, event_id, activity_type)
      values (v_user_b, 'evt-forge-1', 'workspace_visit');
  exception when others then v_sqlstate := sqlstate; end;
  perform test_harness.assert_true('rls_auth', 'forged_insert_user_learning_activity_rejected', v_sqlstate = '42501', v_sqlstate);

  -- Ownership reassignment UPDATE rejected
  v_sqlstate := null;
  begin
    update public.user_preferences set user_id = v_user_b where user_id = v_user_a;
  exception when others then v_sqlstate := sqlstate; end;
  perform test_harness.assert_true('rls_auth', 'ownership_reassignment_update_rejected', v_sqlstate = '42501', v_sqlstate);
  reset role;

  -- User B cross-account isolation checks (SELECT/UPDATE/DELETE see 0 of User A's rows)
  perform set_config('request.jwt.claim.sub', v_user_b::text, true);
  set local role authenticated;

  insert into public.user_preferences (user_id, theme) values (v_user_b, 'dark');
  insert into public.user_algorithm_progress (user_id, algorithm_id, status)
    values (v_user_b, 'dijkstra', 'in_progress');
  insert into public.user_saved_algorithms (user_id, algorithm_id)
    values (v_user_b, 'merge-sort');
  insert into public.user_learning_activity (user_id, event_id, algorithm_id, activity_type)
    values (v_user_b, 'evt-b-1', 'dijkstra', 'workspace_visit');

  -- Cross-user helper check: User B querying helper for User A's UUID must return FALSE
  perform test_harness.assert_true(
    'cross_account',
    'policy_helper_denies_cross_user_uid_probe',
    public.algolens_user_has_current_policy_acceptances(v_user_a) is false
  );

  select count(*) into v_rows from public.profiles where id = v_user_a;
  perform test_harness.assert_true('cross_account', 'user_b_cannot_select_user_a_profile', v_rows = 0);

  select count(*) into v_rows from public.user_preferences where user_id = v_user_a;
  perform test_harness.assert_true('cross_account', 'user_b_cannot_select_user_a_preferences', v_rows = 0);

  select count(*) into v_rows from public.user_algorithm_progress where user_id = v_user_a;
  perform test_harness.assert_true('cross_account', 'user_b_cannot_select_user_a_progress', v_rows = 0);

  select count(*) into v_rows from public.user_saved_algorithms where user_id = v_user_a;
  perform test_harness.assert_true('cross_account', 'user_b_cannot_select_user_a_saved', v_rows = 0);

  select count(*) into v_rows from public.user_learning_activity where user_id = v_user_a;
  perform test_harness.assert_true('cross_account', 'user_b_cannot_select_user_a_activity', v_rows = 0);

  select count(*) into v_rows from public.user_policy_acceptances where user_id = v_user_a;
  perform test_harness.assert_true('cross_account', 'user_b_cannot_select_user_a_policy_acceptances', v_rows = 0);

  update public.profiles set display_name = 'Hijacked' where id = v_user_a;
  get diagnostics v_rows = row_count;
  perform test_harness.assert_true('cross_account', 'user_b_cannot_update_user_a_profile', v_rows = 0);

  delete from public.user_preferences where user_id = v_user_a;
  get diagnostics v_rows = row_count;
  perform test_harness.assert_true('cross_account', 'user_b_cannot_delete_user_a_preferences', v_rows = 0);

  reset role;
  perform set_config('request.jwt.claim.sub', '', true);
end;
$$;

-- =============================================================================
-- 10. Avatar Write Restrictions, Active Session Check & Deletion Lock Controls
-- =============================================================================
do $$
declare
  v_user_a uuid := (select val::uuid from test_harness.vars where key = 'user_a');
  v_user_b uuid := (select val::uuid from test_harness.vars where key = 'user_b');
  v_sess_active uuid := gen_random_uuid();
  v_sess_expired uuid := gen_random_uuid();
  v_sqlstate text;
  v_rows integer;
begin
  -- Insert active and expired sessions for User A
  insert into auth.sessions (id, user_id, not_after)
  values
    (v_sess_active, v_user_a, now() + interval '1 hour'),
    (v_sess_expired, v_user_a, now() - interval '1 minute');

  insert into test_harness.vars (key, val) values ('sess_a', v_sess_active::text);

  -- Verify active session RPC
  set local role service_role;
  perform test_harness.assert_true(
    'security_controls',
    'verify_active_session_accepts_valid_session',
    public.algolens_verify_active_session(v_user_a, v_sess_active::text) is true
  );
  perform test_harness.assert_true(
    'security_controls',
    'verify_active_session_rejects_expired_wrong_or_malformed',
    public.algolens_verify_active_session(v_user_a, v_sess_expired::text) is false
      and public.algolens_verify_active_session(v_user_b, v_sess_active::text) is false
      and public.algolens_verify_active_session(v_user_a, 'not-a-uuid') is false
      and public.algolens_verify_active_session(v_user_a, null) is false
  );
  reset role;

  -- User A avatar upload/update restrictions
  perform set_config('request.jwt.claim.sub', v_user_a::text, true);
  set local role authenticated;

  insert into storage.objects (bucket_id, name, owner)
  values ('avatars', v_user_a::text || '/avatar.png', v_user_a);

  update storage.objects
  set metadata = '{"contentType": "image/png"}'::jsonb
  where bucket_id = 'avatars' and name = v_user_a::text || '/avatar.png';
  get diagnostics v_rows = row_count;
  perform test_harness.assert_true('avatar_restrictions', 'own_avatar_insert_and_update_succeed', v_rows = 1);

  -- Path outside own folder rejected
  v_sqlstate := null;
  begin
    insert into storage.objects (bucket_id, name, owner)
    values ('avatars', v_user_b::text || '/hijack.png', v_user_a);
  exception when others then v_sqlstate := sqlstate; end;
  perform test_harness.assert_true('avatar_restrictions', 'other_user_folder_avatar_insert_denied', v_sqlstate = '42501', v_sqlstate);

  v_sqlstate := null;
  begin
    insert into storage.objects (bucket_id, name, owner)
    values ('avatars', 'root-avatar.png', v_user_a);
  exception when others then v_sqlstate := sqlstate; end;
  perform test_harness.assert_true('avatar_restrictions', 'root_level_avatar_insert_denied', v_sqlstate = '42501', v_sqlstate);

  v_sqlstate := null;
  begin
    insert into storage.objects (bucket_id, name, owner)
    values ('avatars', '/' || v_user_a::text || '/leading-slash.png', v_user_a);
  exception when others then v_sqlstate := sqlstate; end;
  perform test_harness.assert_true('avatar_restrictions', 'leading_slash_avatar_insert_denied', v_sqlstate = '42501', v_sqlstate);
  reset role;

  -- Cross-account avatar isolation (User B cannot read/update/delete User A's avatar)
  perform set_config('request.jwt.claim.sub', v_user_b::text, true);
  set local role authenticated;
  select count(*) into v_rows from storage.objects where bucket_id = 'avatars' and name like v_user_a::text || '/%';
  perform test_harness.assert_true('avatar_restrictions', 'user_b_cannot_select_user_a_avatar', v_rows = 0);
  delete from storage.objects where bucket_id = 'avatars' and name = v_user_a::text || '/avatar.png';
  get diagnostics v_rows = row_count;
  perform test_harness.assert_true('avatar_restrictions', 'user_b_cannot_delete_user_a_avatar', v_rows = 0);
  reset role;

  -- Concurrent deletion lock + single active claim uniqueness + avatar write lock
  insert into public.account_deletion_challenges (user_id, session_id, token_hash, expires_at, deletion_started_at)
  values (v_user_a, v_sess_active::text, repeat('a', 64), now() + interval '5 minutes', now());

  v_sqlstate := null;
  begin
    insert into public.account_deletion_challenges (user_id, session_id, token_hash, expires_at, deletion_started_at)
    values (v_user_a, v_sess_active::text, repeat('b', 64), now() + interval '5 minutes', now());
  exception when others then v_sqlstate := sqlstate; end;
  perform test_harness.assert_true(
    'security_controls',
    'uq_account_deletion_one_active_claim_blocks_concurrent_claim',
    v_sqlstate = '23505',
    v_sqlstate
  );

  perform set_config('request.jwt.claim.sub', v_user_a::text, true);
  set local role authenticated;

  perform test_harness.assert_true(
    'avatar_restrictions',
    'avatar_write_allowed_false_during_active_deletion',
    public.algolens_avatar_write_allowed(v_user_a) is false
  );

  v_sqlstate := null;
  begin
    insert into storage.objects (bucket_id, name, owner)
    values ('avatars', v_user_a::text || '/during-deletion.png', v_user_a);
  exception when others then v_sqlstate := sqlstate; end;
  perform test_harness.assert_true(
    'avatar_restrictions',
    'avatar_insert_blocked_during_active_deletion',
    v_sqlstate = '42501',
    v_sqlstate
  );

  update storage.objects
  set metadata = '{"updated": true}'::jsonb
  where bucket_id = 'avatars' and name = v_user_a::text || '/avatar.png';
  get diagnostics v_rows = row_count;
  perform test_harness.assert_true(
    'avatar_restrictions',
    'avatar_update_blocked_during_active_deletion',
    v_rows = 0
  );

  -- Own avatar delete remains permitted for cleanup
  delete from storage.objects where bucket_id = 'avatars' and name = v_user_a::text || '/avatar.png';
  get diagnostics v_rows = row_count;
  perform test_harness.assert_true(
    'avatar_restrictions',
    'own_avatar_delete_preserved_for_cleanup',
    v_rows = 1
  );

  reset role;
  perform set_config('request.jwt.claim.sub', '', true);
end;
$$;

-- =============================================================================
-- 11. Account Deletion Cascades & Preservation of Other Accounts
-- =============================================================================
do $$
declare
  v_user_a uuid := (select val::uuid from test_harness.vars where key = 'user_a');
  v_user_b uuid := (select val::uuid from test_harness.vars where key = 'user_b');
  v_user_e uuid := (select val::uuid from test_harness.vars where key = 'user_e');
begin
  -- Pre-condition: User A has records in all user-scoped tables
  perform test_harness.assert_true(
    'deletion_cascade',
    'user_a_populated_across_all_tables_before_delete',
    exists (select 1 from auth.sessions where user_id = v_user_a)
      and exists (select 1 from public.profiles where id = v_user_a)
      and exists (select 1 from public.user_preferences where user_id = v_user_a)
      and exists (select 1 from public.user_algorithm_progress where user_id = v_user_a)
      and exists (select 1 from public.user_saved_algorithms where user_id = v_user_a)
      and exists (select 1 from public.user_learning_activity where user_id = v_user_a)
      and exists (select 1 from public.account_deletion_challenges where user_id = v_user_a)
      and exists (select 1 from public.user_policy_acceptances where user_id = v_user_a)
  );

  -- Delete synthetic User A from auth.users
  delete from auth.users where id = v_user_a;

  -- Verify complete cascade removal for User A
  perform test_harness.assert_true(
    'deletion_cascade',
    'user_a_cascaded_from_all_tables',
    not exists (select 1 from auth.users where id = v_user_a)
      and not exists (select 1 from auth.sessions where user_id = v_user_a)
      and not exists (select 1 from public.profiles where id = v_user_a)
      and not exists (select 1 from public.user_preferences where user_id = v_user_a)
      and not exists (select 1 from public.user_algorithm_progress where user_id = v_user_a)
      and not exists (select 1 from public.user_saved_algorithms where user_id = v_user_a)
      and not exists (select 1 from public.user_learning_activity where user_id = v_user_a)
      and not exists (select 1 from public.account_deletion_challenges where user_id = v_user_a)
      and not exists (select 1 from public.user_policy_acceptances where user_id = v_user_a)
  );

  -- Verify User B & User E remain completely intact
  perform test_harness.assert_true(
    'deletion_cascade',
    'other_accounts_remain_intact_after_user_a_delete',
    exists (select 1 from public.profiles where id = v_user_b)
      and exists (select 1 from public.user_preferences where user_id = v_user_b)
      and exists (select 1 from public.user_policy_acceptances where user_id = v_user_b)
      and exists (select 1 from public.profiles where id = v_user_e)
      and exists (select 1 from public.user_preferences where user_id = v_user_e)
      and exists (select 1 from public.user_policy_acceptances where user_id = v_user_e)
  );
end;
$$;

-- =============================================================================
-- Final Report & Exact Test Count Verification
-- =============================================================================
select category, count(*) as assertions_passed
from test_harness.results
where passed is true
group by category
order by min(seq);

select
  count(*) as total_assertions,
  count(*) filter (where passed is true) as passed_assertions,
  count(*) filter (where passed is not true) as failed_assertions
from test_harness.results;

do $$
declare
  v_total integer;
  v_failed integer;
begin
  select count(*), count(*) filter (where passed is not true)
  into v_total, v_failed
  from test_harness.results;

  if v_total = 0 or v_failed > 0 then
    raise exception 'Verification summary failed: total=% failed=%', v_total, v_failed;
  end if;
end;
$$;
