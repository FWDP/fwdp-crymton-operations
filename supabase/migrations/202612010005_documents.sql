begin;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('evidence','evidence',false,5242880,array['application/pdf','image/jpeg','image/png']);

-- Storage policies from unrelated buckets may be permissive. Isolate this
-- bucket even when an existing policy grants access to all objects.
create policy evidence_anon_guard on storage.objects as restrictive for all to anon
  using(bucket_id <> 'evidence') with check(bucket_id <> 'evidence');
create policy evidence_read on storage.objects for select to authenticated
  using(bucket_id='evidence');
create policy evidence_read_guard on storage.objects as restrictive for select to authenticated
  using(bucket_id <> 'evidence' or exists(
    select from public.records r where r.id::text=split_part(storage.objects.name,'/',1)
      and r.kind in ('expenses','budgets') and not r.archived));
create policy evidence_add on storage.objects for insert to authenticated
  with check(bucket_id='evidence');
create policy evidence_add_guard on storage.objects as restrictive for insert to authenticated
  with check(bucket_id <> 'evidence' or (
    name ~ '^[0-9a-f-]{36}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(pdf|jpg|png)$'
    and exists(select from public.records r where r.id::text=split_part(storage.objects.name,'/',1)
      and r.kind in ('expenses','budgets') and r.owner_id=auth.uid()
      and not r.archived and r.status in ('Draft','Returned','Posted'))));
create policy evidence_no_update on storage.objects as restrictive for update to authenticated
  using(bucket_id <> 'evidence') with check(bucket_id <> 'evidence');
create policy evidence_no_delete on storage.objects as restrictive for delete to authenticated
  using(bucket_id <> 'evidence');
commit;
