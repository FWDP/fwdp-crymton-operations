begin;
create schema ops;
revoke all on schema ops from public;
grant usage on schema ops to authenticated;
create table public.roles(
 name text primary key,
 rights text[] not null default '{}'
);
insert into public.roles values
('Administrator','{}'),
('Management','{all_projects,projects,directory,procurement,finance,budgets,review,approve,reject,export}'),
('Project Staff','{projects,edit_project,directory,procurement,request,submit,budget}'),
('Purchasing Staff','{projects,procurement,purchase,request,submit,export}'),
('Accounting Staff','{projects,directory,finance,bill,pay,release,order_summary,export}'),
('Requesting Personnel','{projects,submit,budget}');
create table public.profiles(
 id uuid primary key references auth.users,
 name text not null check(length(trim(name)) between 1 and 120),
 role text not null references public.roles,
 active boolean not null default true,
 email_enabled boolean not null default false
);
create function ops.can_for(person_id uuid, cap text) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select from public.profiles p join public.roles r on p.role=r.name
 where p.id=person_id and active and (p.role='Administrator' or (cap<>'admin' and cap=any(rights))))
$$;
create function ops.can(cap text) returns boolean language sql stable security definer set search_path='' as $$
 select ops.can_for(auth.uid(),cap)
$$;
create table public.organization(
 singleton boolean primary key default true check(singleton),
 name text not null check(trim(name)<>''),
 address text, phone text, email text, logo text default '/crymton.png'
);
insert into public.organization(name) values ('CRYMTON COMTECH SALES & SERVICES');
create table public.categories(
 id uuid primary key default gen_random_uuid(), name text not null check(trim(name)<>''),
 service boolean not null default false, active boolean not null default true, unique(service,name)
);
create table public.audit(
 id bigint generated always as identity primary key, actor uuid default auth.uid(),
 occurred timestamptz not null default now(), entity text not null, previous jsonb, current_data jsonb
);
create function ops.track() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.audit(entity,previous,current_data) values(tg_table_name,to_jsonb(old),to_jsonb(new));
 return new;
end $$;
alter table public.audit enable row level security;
revoke all on public.audit from public, anon,authenticated;
grant select on public.audit to authenticated;
create policy audit_admin on public.audit for select to authenticated using(ops.can('admin'));
do $$
declare t text;
begin
 foreach t in array array['roles','profiles','organization','categories'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from public,anon,authenticated',t);
 execute format('grant select,insert,update on public.%I to authenticated',t);
 execute format('create policy admin on public.%I for all to authenticated using(ops.can(''admin'')) with check(ops.can(''admin''))',t);
 execute format('create trigger monitor after insert or update on public.%I for each row execute function ops.track()',t);
 end loop;
end $$;
create policy self on public.profiles for select to authenticated using(id=auth.uid() and active);
create policy assigned_role on public.roles for select to authenticated using(name in(select role from public.profiles where id=auth.uid() and active));
create policy read_org on public.organization for select to authenticated using(exists(select from public.profiles where id=auth.uid() and active));
create policy read_categories on public.categories for select to authenticated using(ops.can('projects'));
create function public.email_preference(enabled boolean) returns void language sql security definer set search_path='' as $$
 update public.profiles set email_enabled=enabled where id=auth.uid() and active
$$;
revoke execute on function public.email_preference(boolean) from public,anon;
grant execute on function public.email_preference(boolean) to authenticated;
revoke execute on all functions in schema ops from public,anon,authenticated;
grant execute on function ops.can(text) to authenticated;
insert into public.categories(name,service) values ('CCTV Systems',false);
insert into public.categories(name,service) values ('Fire Detection and Alarm Systems',false);
insert into public.categories(name,service) values ('Fire Protection and Sprinkler Systems',false);
insert into public.categories(name,service) values ('Sewage Treatment Plants',false);
insert into public.categories(name,service) values ('Access Control',false);
insert into public.categories(name,service) values ('Door Access Systems',false);
insert into public.categories(name,service) values ('Turnstiles',false);
insert into public.categories(name,service) values ('Traffic Management and Barriers',false);
insert into public.categories(name,service) values ('RFID Systems',false);
insert into public.categories(name,service) values ('Biometrics',false);
insert into public.categories(name,service) values ('Intercom Systems',false);
insert into public.categories(name,service) values ('PABGM Systems',false);
insert into public.categories(name,service) values ('PABX Systems',false);
insert into public.categories(name,service) values ('Burglar Alarm Systems',false);
insert into public.categories(name,service) values ('Air-conditioning',false);
insert into public.categories(name,service) values ('LED Lighting',false);
insert into public.categories(name,service) values ('Audio-Visual Systems',false);
insert into public.categories(name,service) values ('Structured Cabling',false);
insert into public.categories(name,service) values ('Glass Installation',false);
insert into public.categories(name,service) values ('Engineering and Fit-out',false);
insert into public.categories(name,service) values ('Renovations',false);
insert into public.categories(name,service) values ('Electronic Board Repair',false);
insert into public.categories(name,service) values ('Supply',true);
insert into public.categories(name,service) values ('Installation',true);
insert into public.categories(name,service) values ('Dismantling',true);
insert into public.categories(name,service) values ('Configuration',true);
insert into public.categories(name,service) values ('Programming',true);
insert into public.categories(name,service) values ('Preventive Maintenance',true);
insert into public.categories(name,service) values ('Corrective Maintenance',true);
revoke all on sequence public.audit_id_seq from public,anon,authenticated;
commit;
