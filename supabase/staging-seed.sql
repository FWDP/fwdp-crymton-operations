-- Manual, isolated staging only. No identities or financial records are generated.
begin;
insert into public.categories(name) values ('Training project') on conflict do nothing;
commit;
