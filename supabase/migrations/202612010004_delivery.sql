begin;
create table public.delivery_attempts(
 id bigint generated always as identity primary key, notification bigint not null references public.notifications,
 started timestamptz not null default now(), result text not null default 'pending' check(result in ('pending','sent','failed','mock'))
);
create index by_message on public.delivery_attempts(notification,started);
alter table public.delivery_attempts enable row level security;
revoke all on public.delivery_attempts from public,anon,authenticated;
grant select on public.delivery_attempts to authenticated;
create policy admin on public.delivery_attempts for select to authenticated using(ops.can('admin'));
-- A narrow outbox worker, never invoked from a browser. Recheck current recipient access.
create function public.next_delivery() returns table(attempt bigint,message bigint,email text,kind text,document_id uuid)
language plpgsql security definer set search_path='' as $$
declare n record; previous_uid text:=current_setting('request.jwt.claim.sub',true);
begin
 for n in select m.*,u.email as address,r as doc from public.notifications m
 join public.records r on m.document=r.id join public.profiles p on p.id=m.recipient
 join auth.users u on u.id=p.id where p.active and p.email_enabled and u.email is not null
 and m.created>now()-interval '23 hours'
 and not exists(select from public.delivery_attempts a where a.notification=m.id and (a.result in ('sent','mock') or a.started>now()-interval '10 minutes'))
 and (select count(*) from public.delivery_attempts a where a.notification=m.id)<4
 order by m.id for update of m skip locked loop
 perform set_config('request.jwt.claim.sub',n.recipient::text,true);
 if ops.visible(n.doc) then
 insert into public.delivery_attempts(notification) values(n.id) returning id into attempt;
 message:=n.id;email:=n.address;kind:=(n.doc).kind;document_id:=n.document;
 return next;
 end if;
 perform set_config('request.jwt.claim.sub',coalesce(previous_uid,''),true);
 if attempt is not null then exit; end if;
 end loop;
end $$;
create function public.reminders() returns void language sql security definer set search_path='' as $$
 insert into public.notifications(recipient,document,event)
 select p.id,r.id,'Reminder '||(now() at time zone 'Asia/Manila')::date from public.profiles p cross join public.records r
 where p.active and not r.archived and (p.id=r.owner_id or p.role in ('Administrator','Management','Accounting Staff')) and
 ((r.kind='projects' and r.status='Active' and r.due<=(now() at time zone 'Asia/Manila')::date+7)
 or (r.kind='budgets' and r.status in ('Funds Released','For Reconciliation'))
 or (r.kind='billing' and r.status='Issued' and r.due<(now() at time zone 'Asia/Manila')::date and ops.total(r.id,'collections')<r.amount)
 or (r.kind='subcontractor-billing' and r.status='Issued' and ops.total(r.id,'subcontractor-payments')<r.amount))
 on conflict do nothing
$$;
revoke execute on function public.next_delivery(), public.reminders() from public,anon,authenticated;
grant execute on function public.next_delivery(), public.reminders() to service_role;
grant select(id),update(result) on public.delivery_attempts to service_role;
commit;
