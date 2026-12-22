begin;
create type public.module as enum ('clients','suppliers','subcontractors','projects','customer-orders','purchase-requests','purchase-orders','assignments','personnel-allocations','subcontractor-billing','subcontractor-payments','billing','collections','budgets','releases','expenses','returns');
create table public.records(
 id uuid primary key default gen_random_uuid(), kind public.module not null,
 reference text not null check(length(trim(reference)) between 1 and 100),
 name text not null check(length(trim(name)) between 1 and 250),
 owner_id uuid not null default auth.uid() references public.profiles,
 project uuid references public.records, party uuid references public.records, parent uuid references public.records,
 category uuid references public.categories, service uuid references public.categories,
 day date not null default (now() at time zone 'Asia/Manila')::date,
 due date, completed date, progress int check(progress between 0 and 100),
 notes text, detail text, contact text, phone text, email text,
 amount numeric(14,2) check(amount>0), approved numeric(14,2) check(approved>0),
 status text not null, archived boolean not null default false,
 revision int not null default 1, snapshot jsonb,
 check(due is null or due>=day), check(completed is null or completed>=day)
);
create unique index unique_reference on public.records(kind,lower(trim(reference)));
create unique index single_conversion on public.records(parent) where kind='purchase-orders';
create index by_project on public.records(project,kind);
create index by_parent on public.records(parent,kind);
create index by_party on public.records(party);
create table public.project_access(
 project uuid references public.records, person uuid references public.profiles, primary key(project,person)
);
create table public.contracts(project uuid primary key references public.records, amount numeric(14,2) not null check(amount>0));
create table public.items(
 id uuid primary key default gen_random_uuid(), document uuid not null references public.records,
 description text not null check(trim(description)<>''), unit text not null check(trim(unit)<>''),
 quantity numeric(10,3) not null check(quantity>0), price numeric(14,2) not null check(price>0)
);
create index by_document on public.items(document);
create table public.history(
 id bigint generated always as identity primary key, document uuid not null references public.records,
 actor uuid not null default auth.uid() references public.profiles, occurred timestamptz not null default now(),
 status text not null, notes text, amount numeric(14,2)
);
create index by_request on public.history(document);
create function ops.assigned_for(person_id uuid,pid uuid) returns boolean language sql stable security definer set search_path='' as $$
 select ops.can_for(person_id,'all_projects') or (ops.can_for(person_id,'projects') and exists(select from public.project_access where project=pid and person=person_id))
$$;
create function ops.visible_for(person_id uuid,r public.records) returns boolean language sql stable security definer set search_path='' as $$
 select case r.kind
 when 'clients' then ops.can_for(person_id,'directory') and (ops.can_for(person_id,'all_projects') or exists(select from public.records p where p.kind='projects' and p.party=r.id and ops.assigned_for(person_id,p.id)))
 when 'suppliers' then ops.can_for(person_id,'procurement')
 when 'subcontractors' then ops.can_for(person_id,'finance')
 when 'projects' then ops.assigned_for(person_id,r.id)
 else ops.assigned_for(person_id,r.project) and case
 when r.kind='purchase-orders' then ops.can_for(person_id,'procurement') or ops.can_for(person_id,'order_summary')
 when r.kind='purchase-requests' then ops.can_for(person_id,'procurement')
 when r.kind in ('budgets','releases','expenses','returns') then ops.can_for(person_id,'budgets')
 or (ops.can_for(person_id,'finance') and r.status in ('Approved','Funds Released','For Reconciliation','Closed','Posted'))
 or (ops.can_for(person_id,'budget') and (r.owner_id=person_id and r.kind='budgets' or exists(select from public.records b where b.id=r.parent and b.kind='budgets' and b.owner_id=person_id)))
 else ops.can_for(person_id,'finance') end end
$$;
-- Only the current-subject wrappers are executable by application users.
create function ops.assigned(pid uuid) returns boolean language sql stable security definer set search_path='' as $$
 select ops.assigned_for(auth.uid(),pid)
$$;
create function ops.visible(r public.records) returns boolean language sql stable security definer set search_path='' as $$
 select ops.visible_for(auth.uid(),r)
$$;
create table public.notifications(
 id bigint generated always as identity primary key, recipient uuid not null references public.profiles,
 document uuid not null references public.records, event text not null, created timestamptz not null default now(),
 seen boolean not null default false, unique(recipient,document,event)
);
create index inbox on public.notifications(recipient,seen);
do $$
declare t text;
begin
 foreach t in array array['records','project_access','contracts','items','history','notifications'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from public,anon,authenticated',t);
 execute format('grant select on public.%I to authenticated',t);
 if t<>'notifications' then
 execute format('create trigger monitor after insert or update or delete on public.%I for each row execute function ops.track()',t);
 end if;
 end loop;
end $$;
grant insert,delete on public.project_access to authenticated;
create policy assign on public.project_access for all to authenticated using(ops.can('admin')) with check(ops.can('admin') and exists(select from public.records r where r.id=project_access.project and r.kind='projects'));
create policy scoped on public.records for select to authenticated using(ops.visible(records));
create policy contract on public.contracts for select to authenticated using(ops.can('finance') and ops.assigned(project));
create policy lines on public.items for select to authenticated using(ops.can('procurement') and exists(select from public.records where id=document));
create policy events on public.history for select to authenticated using(exists(select from public.records where id=document));
grant update(seen) on public.notifications to authenticated;
create policy inbox on public.notifications for all to authenticated using(recipient=auth.uid() and exists(select from public.records where id=document));
revoke execute on all functions in schema ops from public,anon;
revoke execute on function ops.assigned_for(uuid,uuid),ops.visible_for(uuid,public.records) from authenticated;
grant execute on function ops.assigned(uuid),ops.visible(public.records) to authenticated;
revoke all on sequence public.history_id_seq, public.notifications_id_seq from public,anon,authenticated;
commit;
