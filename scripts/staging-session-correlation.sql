-- Optional, development SQL Editor only. No tokens, IDs or raw payloads returned.
-- Missing DB audit records or missing session fields yield UNKNOWN.
with target as (
 select id from public.profiles where name='QA50ae9ac5da98-Disposable'
 and role='Requesting Personnel' and active
), windows(label, event_name, event_time) as (
 values ('first','token_refreshed',timestamptz '2026-12-24 01:59:58+00'),
        ('out','logout',timestamptz '2026-12-24 02:00:06+00'),
        ('later','token_refreshed',timestamptz '2026-12-24 02:05:54+00')
), candidate as (
 select w.label, a.payload->>'actor_id' actor,
 nullif(coalesce(a.payload->>'session_id',a.payload#>>'{traits,session_id}'),'') sid
 from windows w join auth.audit_log_entries a
 on a.created_at between w.event_time - interval '3 seconds' and w.event_time + interval '3 seconds'
 and a.payload->>'action'=w.event_name
), single_event as (
 select label,min(actor) actor,min(sid) sid from candidate group by label having count(*)=1
)
select case
 when (select count(*) from target)<>1 or f.actor is distinct from t.id::text
 or o.actor is distinct from t.id::text or l.actor is null then 'UNKNOWN'
 when f.sid is null or o.sid is distinct from f.sid or l.sid is null then 'UNKNOWN'
 when l.sid=f.sid then 'SAME SESSION CANDIDATE'
 else 'DISTINCT SESSION CANDIDATE' end as relationship
from (select (select min(id::text) from target) id) t
left join single_event f on f.label='first'
left join single_event o on o.label='out'
left join single_event l on l.label='later';
