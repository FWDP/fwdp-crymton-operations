-- Read-only, before the FIRST migration. Expect zero rows.
select 'ops schema exists' as blocker where to_regnamespace('ops') is not null
union all select 'missing auth or storage dependency' where
  to_regclass('auth.users') is null or to_regprocedure('auth.uid()') is null
  or to_regclass('storage.objects') is null or to_regclass('storage.buckets') is null
union all select 'Storage objects RLS disabled' where not exists(
  select from pg_class where oid=to_regclass('storage.objects') and relrowsecurity)
union all select 'missing role '||r from unnest(array['anon','authenticated','service_role']) r
  where to_regrole(r) is null
union all select 'public name collision '||n from unnest(array[
  'roles','profiles','organization','categories','audit','records','project_access',
  'contracts','items','history','notifications','delivery_attempts','project_updates','module'
]) n where to_regtype('public.'||n) is not null or to_regclass('public.'||n) is not null
union all select 'function exists '||proname from pg_proc where pronamespace='public'::regnamespace
  and proname in ('email_preference','transact','record_progress','next_delivery','reminders')
union all select 'evidence bucket already exists' where exists(
  select from storage.buckets where id='evidence' or name='evidence')
union all select 'existing evidence policy '||policyname from pg_policies
  where schemaname='storage' and tablename='objects' and policyname like 'evidence%';
