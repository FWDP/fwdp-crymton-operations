begin;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('evidence','evidence',false,5242880,array['application/pdf','image/jpeg','image/png']);
create policy evidence_read on storage.objects for select to authenticated
 using(bucket_id='evidence' and exists(select from public.records r where r.id::text=split_part(storage.objects.name,'/',1) and r.kind in ('expenses','budgets')));
create policy evidence_add on storage.objects for insert to authenticated
 with check(bucket_id='evidence' and name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(pdf|jpg|png)$'
 and exists(select from public.records r where r.id::text=split_part(storage.objects.name,'/',1)
 and r.kind in ('expenses','budgets') and r.owner_id=auth.uid() and not r.archived and r.status in ('Draft','Returned','Posted')));
commit;
