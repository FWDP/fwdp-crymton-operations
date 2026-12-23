-- Development SQL Editor only. Read-only aggregate for a unique synthetic profile.
with target as (
 select id from public.profiles where name='QA50ae9ac5da98-Disposable'
 and role='Requesting Personnel' and active
), events as (
 select a.created_at, a.payload->>'action' as action
 from auth.audit_log_entries a join target t on a.payload->>'actor_id'=t.id::text
 where a.created_at between '2026-12-23 16:15:00+00' and '2026-12-23 18:00:00+00'
 and (select count(*) from target)=1
), fixtures as (
 select count(*)=2 and count(distinct kind)=2 and count(distinct project)=1 and count(project)=2 as same_project
 from public.records where (kind='billing' and reference='QA50ae9ac5da98-Invoice')
 or (kind='purchase-orders' and reference='QA50ae9ac5da98-Materials')
)
select (select count(*) from target) as matching_profiles, same_project,
 not has_table_privilege('authenticated','public.records','UPDATE') as update_grant_absent,
 (select count(*) from events where action='token_refreshed' and created_at>='2026-12-23 17:24:36.457+00') as refresh_candidates,
 (select json_agg(json_build_object('utc',created_at at time zone 'UTC','event',action) order by created_at)
 from events where action in ('login','logout','token_refreshed','user_recovery_requested','user_modified','user_password_updated')) as timeline
from fixtures;
