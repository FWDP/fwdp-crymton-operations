begin;
create function ops.allowed(ok boolean) returns void language plpgsql set search_path='' as $$
begin
 if ok is not true then raise exception 'Action unavailable. Check access, status, references and amounts.'; end if;
end $$;
create function ops.related(key uuid, expected public.module, pid uuid default null) returns public.records language plpgsql set search_path='' as $$
declare r public.records;
begin
 select * into r from public.records where id=key for update;
 perform ops.allowed(r.kind=expected and not r.archived and (pid is null or r.project=pid));
 return r;
end $$;
create function ops.total(key uuid, k public.module) returns numeric language sql set search_path='' as $$
 select coalesce(sum(amount),0) from public.records where parent=key and kind=k and status not in ('Draft','Voided')
$$;
create function public.transact(action text, data jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare
 r public.records; p public.records; linked public.records; original public.records;
 k public.module; a numeric(14,2); cap text; editing boolean:=action='edit';
begin
 perform ops.allowed(ops.can('projects'));
 if action<>'create' then
  select * into original from public.records where id=(data->>'id')::uuid and ops.visible(records) for update;
  perform ops.allowed(found and ops.visible(original) and not original.archived and original.revision=(data->>'revision')::int);
  r:=original;
 end if;
 if action in ('create','edit') then
  select * into r from jsonb_populate_record(null::public.records,data - array['snapshot','archived','owner_id','approved','revision','status','id']);
  k:=r.kind;
  cap:=case k when 'suppliers' then 'purchase' when 'purchase-requests' then 'request' when 'purchase-orders' then 'purchase'
   when 'budgets' then 'budget' when 'releases' then 'release' when 'expenses' then 'budget' when 'returns' then 'release'
   when 'billing' then 'bill' when 'subcontractor-billing' then 'bill' when 'collections' then 'pay' when 'subcontractor-payments' then 'pay'
   when 'customer-orders' then 'bill' when 'projects' then 'edit_project' else 'admin' end;
  perform ops.allowed(ops.can(cap));
  -- Only a role that can read a register may write to it.
  if k in ('purchase-requests','purchase-orders','suppliers') then perform ops.allowed(ops.can('procurement')); end if;
  if k in ('billing','subcontractor-billing','customer-orders','collections','subcontractor-payments','releases','returns') then perform ops.allowed(ops.can('finance')); end if;
  perform ops.allowed((data->>'amount') is null or data->>'amount' ~ '^[0-9]+([.][0-9]{1,2})?$');
  r.id:=coalesce(original.id,gen_random_uuid()); r.revision:=coalesce(original.revision,0)+1;
  r.owner_id:=coalesce(original.owner_id,auth.uid()); r.archived:=false;
  r.status:=case when k in ('billing','subcontractor-billing','budgets','purchase-requests') then 'Draft'
   when k='purchase-orders' then 'Ordered' when k='projects' and r.completed is not null then 'Completed'
   when k in ('clients','projects','suppliers','subcontractors','assignments') then 'Active' else 'Posted' end;
  if editing then
   perform ops.allowed(original.kind=k and original.status in ('Active','Draft','Returned','Completed')
    and (original.status in ('Active','Completed') or original.owner_id=auth.uid() or ops.can('admin'))
    and original.project is not distinct from r.project and original.party is not distinct from r.party and original.parent is not distinct from r.parent);
  end if;
  if k in ('clients','suppliers','subcontractors','projects') then
   perform ops.allowed(r.project is null);
  else
   perform ops.allowed(ops.assigned(r.project));
   p:=ops.related(r.project,'projects');
  end if;
  if k not in ('billing','purchase-orders','personnel-allocations','subcontractor-billing','subcontractor-payments','collections','releases','expenses','returns','budgets') then
   perform ops.allowed(r.parent is null);
  end if;
  if k not in ('projects','assignments','purchase-orders') then perform ops.allowed(r.party is null); end if;
  if k in ('clients','suppliers','subcontractors') then r.amount:=null;
  elsif k='projects' then
   if not editing then perform ops.allowed(ops.can('admin')); end if;
   perform ops.related(r.party,'clients');
   perform ops.allowed(r.progress is not null and r.due is not null and (r.completed is null or r.progress=100));
   perform ops.allowed(exists(select from public.categories where id=r.category and not service and (active or id=original.category))
    and exists(select from public.categories where id=r.service and service and (active or id=original.service)));
   a:=r.amount; r.amount:=null;
  elsif k='assignments' then
   perform ops.related(r.party,'subcontractors');
   perform ops.allowed(r.amount>=greatest(ops.total(r.id,'personnel-allocations'),ops.total(r.id,'subcontractor-billing')));
  elsif k in ('purchase-orders','purchase-requests') then
   if k='purchase-orders' then
    perform ops.related(r.party,'suppliers');
    if r.parent is not null then
     linked:=ops.related(r.parent,'purchase-requests',p.id);
     perform ops.allowed(linked.status='Approved');
     update public.records set status='Converted',revision=revision+1 where id=r.parent;
     insert into public.history(document,status) values(r.parent,'Converted');
    end if;
   end if;
   perform ops.allowed(not exists(select from jsonb_array_elements(data->'lines') line
    where line->>'price' !~ '^[0-9]+([.][0-9]{1,2})?$' or line->>'quantity' !~ '^[0-9]+([.][0-9]{1,3})?$'));
   select sum(round(quantity*price,2)) into r.amount from jsonb_to_recordset(data->'lines') as x(quantity numeric(10,3),price numeric(14,2));
  elsif k in ('personnel-allocations','subcontractor-billing') then
   linked:=ops.related(r.parent,'assignments',p.id);
   perform ops.allowed(r.amount+ops.total(r.parent,k)<=linked.amount);
  elsif k in ('collections','subcontractor-payments') then
   linked:=ops.related(r.parent,(case when k='collections' then 'billing' else 'subcontractor-billing' end)::public.module,p.id);
   perform ops.allowed(linked.status='Issued' and r.amount+ops.total(r.parent,k)<=linked.amount);
  elsif k='billing' then
   perform ops.allowed(r.detail in ('Down payment','Progress billing','Final billing') and r.due is not null);
   if r.parent is not null then perform ops.related(r.parent,'customer-orders',p.id); end if;
  elsif k='budgets' then
   perform ops.allowed(r.due is not null and trim(r.detail)<>'');
   if r.parent is not null then
    perform ops.allowed(exists(select from public.records x where x.id=r.parent and x.project=p.id and x.kind in ('purchase-orders','purchase-requests') and ops.visible(x)));
   end if;
  elsif k in ('releases','expenses','returns') then
   linked:=ops.related(r.parent,'budgets',p.id);
   a:=ops.total(r.parent,'releases');
   if k='releases' then
    perform ops.allowed(linked.status in ('Approved','Funds Released') and a+r.amount<=linked.approved);
    update public.records set status='Funds Released',revision=revision+1 where id=r.parent;
    insert into public.history(document,status,amount) values(r.parent,'Funds Released',r.amount);
   else
    perform ops.allowed(linked.status in ('Funds Released','For Reconciliation'));
    if k='expenses' then perform ops.allowed(linked.owner_id=auth.uid() or ops.can('admin'));
    else perform ops.allowed(ops.total(r.parent,'returns')+r.amount<=a); end if;
   end if;
  end if;
  perform ops.allowed(k in ('projects','clients','subcontractors','suppliers') or r.amount is not null);
  insert into public.records select r.* on conflict(id) do update set
   reference=r.reference,name=r.name,day=r.day,due=r.due,notes=r.notes,detail=r.detail,contact=r.contact,phone=r.phone,email=r.email,
   category=r.category,service=r.service,progress=r.progress,completed=r.completed,amount=r.amount,status=r.status,revision=r.revision;
  if k='projects' and (not editing or a is not null) then
   perform ops.allowed(ops.can('finance') and a>0);
   insert into public.contracts values(r.id,a) on conflict(project) do update set amount=a;
  end if;
  if k in ('purchase-requests','purchase-orders') then
   delete from public.items where document=r.id;
   insert into public.items(document,description,unit,quantity,price) select r.id,description,unit,quantity,price from jsonb_to_recordset(data->'lines') as x(description text,unit text,quantity numeric,price numeric);
  end if;
 else
  k:=r.kind;
  case action
  when 'void' then
   perform ops.allowed(ops.can('admin') and length(trim(data->>'comment'))>=5);
   if k in ('collections','subcontractor-payments') then
    perform ops.allowed(r.status='Posted');
    perform ops.related(r.parent,(case when k='collections' then 'billing' else 'subcontractor-billing' end)::public.module,r.project);
   else
    perform ops.allowed(k in ('billing','subcontractor-billing') and r.status='Issued'
     and ops.total(r.id,'collections')=0 and ops.total(r.id,'subcontractor-payments')=0);
   end if;
   r.status:='Voided';
  when 'archive' then
   perform ops.allowed(ops.can('admin') and k in ('clients','projects','subcontractors','suppliers')
    and not exists(select from public.records where (party=r.id or project=r.id) and not archived));
   r.archived:=true;
  when 'issue' then
   perform ops.allowed(k in ('billing','subcontractor-billing') and r.status='Draft' and ops.can('bill'));
   p:=ops.related(r.project,'projects');
   if k='subcontractor-billing' then
    linked:=ops.related(r.parent,'assignments',p.id);
    perform ops.allowed(ops.total(r.parent,k)+r.amount<=linked.amount);
   end if;
   select jsonb_build_object('issuer',to_jsonb(o),'counterparty',c.name) into r.snapshot from public.organization o,public.records c where c.id=coalesce(linked.party,p.party);
   r.status:='Issued';
  when 'deliver' then
   perform ops.allowed(k='purchase-orders' and r.status='Ordered' and ops.can('purchase')); r.status:='Delivered';
  when 'submit' then
   perform ops.allowed(k in ('budgets','purchase-requests') and r.status in ('Draft','Returned') and r.owner_id=auth.uid()
    and ops.can('submit') and ops.can(case when k='budgets' then 'budget' else 'request' end)); r.status:='Submitted';
  when 'review','approve','reject','return' then
   perform ops.allowed(k in ('budgets','purchase-requests') and r.status in ('Submitted','Under Review') and r.owner_id<>auth.uid()
    and ops.can(case when action='return' then 'review' else action end));
   r.status:=case action when 'review' then 'Under Review' when 'approve' then 'Approved' when 'reject' then 'Rejected' else 'Returned' end;
   if action='approve' then
    perform ops.allowed((data->>'approved') is null or data->>'approved' ~ '^[0-9]+([.][0-9]{1,2})?$');
    r.approved:=coalesce((data->>'approved')::numeric,r.amount); end if;
  when 'reconcile' then
   perform ops.allowed(k='budgets' and r.status='Funds Released' and (r.owner_id=auth.uid() or ops.can('release'))); r.status:='For Reconciliation';
  when 'close' then
   perform ops.allowed(k='budgets' and r.status='For Reconciliation' and ops.can('release') and
    ops.total(r.id,'releases')=ops.total(r.id,'expenses')+ops.total(r.id,'returns')); r.status:='Closed';
  else raise exception 'Invalid action';
  end case;
  update public.records set status=r.status,revision=revision+1,approved=r.approved,archived=r.archived,snapshot=r.snapshot where id=r.id;
 end if;
 insert into public.history(document,status,notes,amount) values(r.id,case when r.archived then 'Archived' else r.status end,data->>'comment',coalesce(r.approved,r.amount));
 insert into public.notifications(recipient,document,event)
 select id,r.id,r.status||' #'||coalesce(original.revision+1,1) from public.profiles where active and ops.visible_for(id,r) and
 (id=coalesce(linked.owner_id,r.owner_id) or role in ('Administrator','Management','Accounting Staff')) on conflict do nothing;
 return r.id;
end $$;
revoke execute on function ops.allowed(boolean),ops.related(uuid,public.module,uuid),ops.total(uuid,public.module) from public,anon,authenticated;
revoke execute on function public.transact(text,jsonb) from public,anon;
grant execute on function public.transact(text,jsonb) to authenticated;
commit;
