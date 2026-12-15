-- Owner inspection for algolens-dev (qzbgpjqaervfmhuvgdgc).
-- Confirm the ref in the dashboard before running. SELECT statements only.
-- Inspect catalog metadata and bucket settings. No user records or secrets are requested.
select current_database() as database_name, current_user as inspecting_role,
       current_setting('server_version') as postgres_version;

-- Missing tables remain visible with NULL catalog fields.
with targets(name) as (values ('profiles'), ('user_preferences'), ('user_algorithm_progress'),
  ('user_saved_algorithms'), ('user_learning_activity'), ('account_deletion_challenges'))
select t.name, c.relkind, pg_get_userbyid(c.relowner) as owner,
       c.relrowsecurity as rls_enabled, c.relforcerowsecurity as rls_forced,
       (select jsonb_agg(jsonb_build_object('name', a.attname,
          'type', format_type(a.atttypid, a.atttypmod), 'required', a.attnotnull,
          'default', pg_get_expr(d.adbin, d.adrelid)) order by a.attnum)
        from pg_attribute a left join pg_attrdef d on d.adrelid=a.attrelid and d.adnum=a.attnum
        where a.attrelid=c.oid and a.attnum>0 and not a.attisdropped) as columns,
       (select jsonb_agg(pg_get_constraintdef(k.oid) order by k.conname)
        from pg_constraint k where k.conrelid=c.oid) as constraints
from targets t left join pg_class c on c.oid=to_regclass(format('public.%I', t.name))
order by t.name;

-- Inspect every policy on the target relations. Broad storage policies can also cover avatars.
select schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
from pg_policies
where (schemaname='public' and tablename in ('profiles','user_preferences','user_algorithm_progress',
  'user_saved_algorithms','user_learning_activity','account_deletion_challenges'))
  or (schemaname='storage' and tablename='objects')
order by schemaname, tablename, policyname;

-- Direct table ACLs for ALL grantees, including PUBLIC, owner and custom roles.
select c.relname, coalesce(r.rolname,'PUBLIC') as grantee, p.privilege_type, p.is_grantable
from pg_class c cross join lateral aclexplode(coalesce(c.relacl, acldefault('r', c.relowner))) p
left join pg_roles r on r.oid=p.grantee
where c.relnamespace='public'::regnamespace and c.relname in ('profiles','user_preferences',
  'user_algorithm_progress','user_saved_algorithms','user_learning_activity','account_deletion_challenges')
order by c.relname, grantee, p.privilege_type;

-- Column-specific grants may remain even without table-level rights.
select c.relname, a.attname, coalesce(r.rolname,'PUBLIC') as grantee, x.privilege_type, x.is_grantable
from pg_class c join pg_attribute a on a.attrelid=c.oid and a.attnum>0 and not a.attisdropped
cross join lateral aclexplode(a.attacl) x left join pg_roles r on r.oid=x.grantee
where c.relnamespace='public'::regnamespace and c.relname in ('profiles','user_preferences',
  'user_algorithm_progress','user_saved_algorithms','user_learning_activity','account_deletion_challenges')
order by c.relname, a.attname, grantee;

-- Effective table privileges include role inheritance and PUBLIC; check delegation separately.
select c.relname, r.rolname, r.rolsuper, r.rolbypassrls, p.privilege_type,
       has_table_privilege(r.oid, c.oid, p.privilege_type) as effective,
       has_table_privilege(r.oid, c.oid, p.privilege_type || ' WITH GRANT OPTION') as can_delegate
from pg_class c cross join pg_roles r cross join lateral aclexplode(acldefault('r', c.relowner)) p
where r.rolname in ('anon','authenticated','service_role') and p.grantee=c.relowner
  and c.relnamespace='public'::regnamespace and c.relname in ('profiles','user_preferences',
  'user_algorithm_progress','user_saved_algorithms','user_learning_activity','account_deletion_challenges')
order by c.relname, r.rolname, p.privilege_type;

-- Review signatures, SECURITY DEFINER, search_path, body, direct ACL and effective EXECUTE.
select f.oid::regprocedure as signature, pg_get_userbyid(f.proowner) as owner,
       f.prosecdef as security_definer, f.proconfig, pg_get_functiondef(f.oid) as definition,
       coalesce(f.proacl, acldefault('f',f.proowner)) as direct_acl, r.rolname,
       has_function_privilege(r.oid,f.oid,'EXECUTE') as can_execute
from pg_proc f cross join pg_roles r
where f.pronamespace='public'::regnamespace and f.proname in ('algolens_set_updated_at',
  'algolens_handle_new_user','algolens_verify_active_session','algolens_avatar_write_allowed')
  and r.rolname in ('anon','authenticated','service_role')
order by signature, r.rolname;

select t.tgrelid::regclass as relation, t.tgname, t.tgenabled, pg_get_triggerdef(t.oid) as definition
from pg_trigger t join pg_class c on c.oid=t.tgrelid join pg_namespace n on n.oid=c.relnamespace
where not t.tgisinternal and ((n.nspname='auth' and c.relname='users') or
  (n.nspname='public' and c.relname in ('profiles','user_preferences','user_algorithm_progress',
  'user_saved_algorithms','user_learning_activity','account_deletion_challenges')))
order by relation, t.tgname;

select i.indexrelid::regclass as index_name, i.indisunique, i.indisvalid, i.indisready,
       pg_get_indexdef(i.indexrelid) as definition, pg_get_expr(i.indpred,i.indrelid) as predicate
from pg_index i where i.indrelid=to_regclass('public.account_deletion_challenges')
order by index_name;

-- Conditional SELECTs also work on projects lacking Storage or CLI migration history.
-- XML carries only the selected settings/version numbers. NULL means the relation is absent.
select case when to_regclass('storage.buckets') is not null then query_to_xml(
  $query$select id, public, file_size_limit, allowed_mime_types from storage.buckets where id='avatars'$query$,
  true, false, '') end as avatar_bucket;
select case when to_regclass('supabase_migrations.schema_migrations') is not null then query_to_xml(
  $query$select version from supabase_migrations.schema_migrations order by version$query$,
  true, false, '') end as recorded_migration_versions;
