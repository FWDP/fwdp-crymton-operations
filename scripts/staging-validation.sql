-- Read only. Expect no findings after the sixth migration.
with app(name) as (values
 ('roles'),('profiles'),('organization'),('categories'),('audit'),('records'),
 ('project_access'),('contracts'),('items'),('history'),('notifications'),
 ('delivery_attempts'),('project_updates')
), routines as (
 select oid,proname,prosecdef,proconfig from pg_proc
 where pronamespace='ops'::regnamespace or (pronamespace='public'::regnamespace
   and proname in ('transact','record_progress','email_preference','reminders','next_delivery'))
)
select 'missing table or RLS '||name as finding from app where not exists(
 select from pg_class where oid=to_regclass('public.'||name) and relrowsecurity)
union all select 'anonymous grant on '||name from app
 where has_table_privilege('anon',to_regclass('public.'||name),'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')
union all select 'direct record writes on '||name from app
 where name in ('records','audit','items','contracts','project_updates','history','delivery_attempts')
 and (has_any_column_privilege('authenticated',to_regclass('public.'||name),'UPDATE,INSERT')
 or has_table_privilege('authenticated',to_regclass('public.'||name),'DELETE,TRUNCATE'))
union all select 'client sequence access '||relname from pg_class where relnamespace='public'::regnamespace and relkind='S' and relname in ('audit_id_seq','delivery_attempts_id_seq','notifications_id_seq','history_id_seq') and (has_sequence_privilege('authenticated',oid,'SELECT,UPDATE,USAGE') or has_sequence_privilege('anon',oid,'SELECT,UPDATE,USAGE'))
union all select 'anonymous execute on '||proname from routines
 where has_function_privilege('anon',oid,'EXECUTE')
union all select 'unexpected authenticated function permission '||proname from routines
 where has_function_privilege('authenticated',oid,'EXECUTE') <>
 (proname in ('can','assigned','visible','transact','email_preference','record_progress'))
union all select 'unrestricted definer search path '||proname from routines
 where prosecdef and not coalesce(proconfig @> array['search_path=""'],false)
union all select 'missing private evidence bucket or size limit' where not exists(
 select from storage.buckets where id='evidence' and not public and file_size_limit=5242880)
union all select 'missing evidence guard '||n from unnest(array['evidence_anon_guard',
 'evidence_read_guard','evidence_add_guard','evidence_no_update','evidence_no_delete']) n
 where not exists(select from pg_policies where schemaname='storage' and tablename='objects'
 and policyname=n and permissive='RESTRICTIVE');
