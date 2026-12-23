-- Development only: gfxnotuborjctcgrbiua. Use the whole file in SQL Editor.
-- Requires the original controlled QA run, no external hooks and disabled mail.
-- Simulates authenticated database roles. No credentials or profile edits.
-- Both the inner exception and outer rollback discard test rows. Sequences advance.
begin;
set local lock_timeout='2s';
set local statement_timeout='20s';
do $proof$
declare
  prefix constant text := 'QA50ae9ac5da98-';
  tag text := 'QA007-'||gen_random_uuid()::text;
  project_id uuid; supplier uuid; buyer uuid; staff uuid; finance uuid; reviewer uuid;
  budget uuid; request_id uuid; invoice uuid; revision_test uuid; partial_request uuid; discounted uuid; posted uuid; base jsonb; order_data jsonb;
  phase text := 'controlled data preflight';
  finished boolean := false;
begin
  select id into strict project_id from public.records where reference=prefix||'Orchid' and kind='projects' and not archived;
  select party,owner_id into strict supplier,buyer from public.records where project=project_id and reference=prefix||'Materials' and kind='purchase-orders';
  select owner_id into strict staff from public.records where project=project_id and reference=prefix||'Travel' and kind='budgets';
  select owner_id into strict finance from public.records where project=project_id and reference=prefix||'Advance' and kind='releases';
  select h.actor into strict reviewer from public.history h join public.records r on r.id=h.document
    where r.project=project_id and r.reference=prefix||'Travel' and h.status='Approved';
  if (select count(*) from public.profiles where active and name like 'QA-%' and
    ((id=buyer and role='Purchasing Staff') or (id=staff and role='Requesting Personnel')
    or (id=finance and role='Accounting Staff') or (id=reviewer and role='Management')))<>4
    then raise exception 'Controlled profiles unavailable'; end if;

  base:=jsonb_build_object('project',project_id,'day',current_date-2,'name',tag);
  begin
    set local role authenticated;
    perform set_config('request.jwt.claim.sub',staff::text,true);
    phase:='direct access';
    if current_user<>'authenticated' or auth.uid() is distinct from staff or
       exists(select from public.contracts where project=project_id) or
       exists(select from public.records where reference=prefix||'Restricted') or
       exists(select from public.audit) then raise exception 'Visibility'; end if;
    begin
      update public.audit set actor=staff where false;
      raise exception 'Unexpected audit update privilege';
    exception when insufficient_privilege then null; end;
    begin
      delete from public.history where false;
      raise exception 'Unexpected history delete privilege';
    exception when insufficient_privilege then null; end;
    begin
      insert into public.records select * from public.records where false;
      raise exception 'Unexpected record insert privilege';
    exception when insufficient_privilege then null; end;

    phase:='budget submission';
    budget:=public.transact('create',base||jsonb_build_object('kind','budgets','reference',tag,'amount',100,'detail','QA transport','due',current_date+1));
    perform public.transact('submit',jsonb_build_object('id',budget,'revision',1));
    perform set_config('request.jwt.claim.sub',reviewer::text,true);
    perform public.transact('approve',jsonb_build_object('id',budget,'revision',2,'approved',90));

    phase:='partial release and P1001 expense';
    perform set_config('request.jwt.claim.sub',finance::text,true);
    perform public.transact('create',base||jsonb_build_object('kind','releases','reference',tag,'parent',budget,'amount',15));
    begin
      perform public.transact('create',base||jsonb_build_object('kind','releases','reference',tag||'B','parent',budget,'amount',75.01));
      raise exception using errcode='P7001';
    exception when sqlstate 'P0001' then null; end;
    perform public.transact('create',base||jsonb_build_object('kind','releases','reference',tag||'B','parent',budget,'amount',25));
    perform set_config('request.jwt.claim.sub',staff::text,true);
    begin
      perform public.transact('create',base||jsonb_build_object('kind','expenses','reference',tag,'parent',budget,'amount',40.01));
      raise exception 'Excess expense accepted';
    exception when sqlstate 'P1001' then null; end;
    perform public.transact('create',base||jsonb_build_object('kind','expenses','reference',tag,'parent',budget,'amount',35));
    perform public.transact('reconcile',jsonb_build_object('id',budget,'revision',5));

    phase:='P1001 return and exact closure';
    perform set_config('request.jwt.claim.sub',finance::text,true);
    begin
      perform public.transact('create',base||jsonb_build_object('kind','returns','reference',tag,'parent',budget,'amount',5.01));
      raise exception 'Excess return accepted';
    exception when sqlstate 'P1001' then null; end;
    perform public.transact('create',base||jsonb_build_object('kind','returns','reference',tag,'parent',budget,'amount',5));
    perform set_config('request.jwt.claim.sub',staff::text,true);
    begin
      perform public.transact('create',base||jsonb_build_object('kind','expenses','reference',tag||'E','parent',budget,'amount',0.01));
      raise exception 'Expense after return accepted';
    exception when sqlstate 'P1001' then null; end;
    perform set_config('request.jwt.claim.sub',finance::text,true);
    perform public.transact('close',jsonb_build_object('id',budget,'revision',6));
    if not exists(select from public.records where id=budget and status='Closed' and approved=90)
      then raise exception 'Balance'; end if;

    phase:='overdue invoice and settlement';
    invoice:=public.transact('create',base||jsonb_build_object('kind','billing','reference',tag,'amount',100,'due',current_date-1,'detail','Final billing'));
    perform public.transact('issue',jsonb_build_object('id',invoice,'revision',1));
    phase:='procurement segregation';
    perform set_config('request.jwt.claim.sub',buyer::text,true);
    if exists(select from public.records where id in (invoice,budget)) then raise exception 'RLS'; end if;
    begin
      perform public.transact('create',base||jsonb_build_object('kind','collections','reference',tag||'C','parent',invoice,'amount',1));
      raise exception using errcode='P7001';
    exception when sqlstate 'P0001' then null; end;
    perform set_config('request.jwt.claim.sub',finance::text,true);
    phase:='partial collection and settlement';
    perform public.transact('create',base||jsonb_build_object('kind','collections','reference',tag,'parent',invoice,'amount',40));
    begin
      perform public.transact('create',base||jsonb_build_object('kind','collections','reference',tag||'B','parent',invoice,'amount',60.01));
      raise exception using errcode='P7001';
    exception when sqlstate 'P0001' then null; end;
    perform public.transact('create',base||jsonb_build_object('kind','collections','reference',tag||'B','parent',invoice,'amount',60));

    perform set_config('request.jwt.claim.sub',buyer::text,true);
    order_data:=base||jsonb_build_object('kind','purchase-requests','reference',tag,'lines',
      '[{"description":"A","quantity":2,"unit":"m","price":25},{"description":"B","quantity":1,"unit":"m","price":50}]'::jsonb);
    request_id:=public.transact('create',order_data);
    perform public.transact('submit',jsonb_build_object('id',request_id,'revision',1));
    perform set_config('request.jwt.claim.sub',reviewer::text,true);
    perform public.transact('approve',jsonb_build_object('id',request_id,'revision',2));
    perform set_config('request.jwt.claim.sub',buyer::text,true);
    phase:='P1002 and approval rollback';
    order_data:=order_data||jsonb_build_object('kind','purchase-orders','party',supplier,'parent',request_id);
    begin
      perform public.transact('create',jsonb_set(order_data,'{lines,1,price}','50.01'));
      raise exception 'Excess order accepted';
    exception when sqlstate 'P1002' then null; end;
    if not exists(select from public.records where id=request_id and revision=3 and status='Approved')
       or exists(select from public.history where document=request_id and status='Converted')
       then raise exception 'Approval changed'; end if;
    posted:=public.transact('create',order_data);
    if not exists(select from public.records where id=posted and amount=100)
      or not exists(select from public.records where id=request_id and status='Converted')
      then raise exception 'Exact conversion'; end if;

    phase:='partial approval and below-limit conversion';
    partial_request:=public.transact('create',(order_data-'parent'-'party')||jsonb_build_object('kind','purchase-requests','reference',tag||'P'));
    perform public.transact('submit',jsonb_build_object('id',partial_request,'revision',1));
    perform set_config('request.jwt.claim.sub',reviewer::text,true);
    perform public.transact('approve',jsonb_build_object('id',partial_request,'revision',2,'approved',90));
    perform set_config('request.jwt.claim.sub',buyer::text,true);
    order_data:=order_data||jsonb_build_object('reference',tag||'P','parent',partial_request);
    begin
      perform public.transact('create',jsonb_set(order_data,'{lines,1,price}','40.01'));
      raise exception 'Exceeded partial approval';
    exception when sqlstate 'P1002' then null; end;
    discounted:=public.transact('create',jsonb_set(order_data,'{lines,1,price}','39.99'));
    if not exists(select from public.records where id=discounted and amount=89.99)
      or not exists(select from public.records where id=partial_request and approved=90 and status='Converted')
      then raise exception 'Discounted conversion'; end if;

    phase:='return, resubmit and reject';
    revision_test:=public.transact('create',(order_data-'parent'-'party')||jsonb_build_object('kind','purchase-requests','reference',tag||'R'));
    perform public.transact('submit',jsonb_build_object('id',revision_test,'revision',1));
    perform set_config('request.jwt.claim.sub',reviewer::text,true);
    perform public.transact('return',jsonb_build_object('id',revision_test,'revision',2));
    perform set_config('request.jwt.claim.sub',buyer::text,true);
    perform public.transact('submit',jsonb_build_object('id',revision_test,'revision',3));
    perform set_config('request.jwt.claim.sub',reviewer::text,true);
    perform public.transact('reject',jsonb_build_object('id',revision_test,'revision',4));
    if not exists(select from public.records where id=revision_test and status='Rejected') then raise exception 'Rejection'; end if;

    phase:='stored audit and ledger';
    reset role;
    if ops.total(budget,'releases')<>40 or ops.total(invoice,'collections')<>100 or ops.total(budget,'expenses')<>35 or ops.total(budget,'returns')<>5
      or not exists(select from public.audit where entity='records' and actor=buyer and current_data->>'id'=posted::text)
      or not exists(select from public.history where document=budget and actor=reviewer and status='Approved')
      then raise exception 'Attribution or total'; end if;
    finished:=true;
    raise exception using errcode='Z7007';
  exception when sqlstate 'Z7007' then
    if not finished then raise; end if;
  end;
  phase:='rollback';
  if exists(select from public.records where name=tag)
    or exists(select from public.audit where current_data->>'name'=tag)
    or exists(select from public.history where document in (budget,request_id,posted,invoice,partial_request,discounted,revision_test))
    or exists(select from public.notifications where document in (budget,request_id,posted,invoice,partial_request,discounted,revision_test))
    then raise exception 'Residual data'; end if;
  perform set_config('qa.proof','PASS',true);
  raise notice 'QA007 PASS: P1001 x3, P1002 x2, exact limits, settlement, attribution and rollback';
exception when others then
  raise exception 'QA007 stopped at % (SQLSTATE %)',phase,sqlstate;
end $proof$;
select current_setting('qa.proof') as enforcement_and_rollback,
       '40.01 / 40, 5.01 / 5 and 0.01 / 0 rejected' as p1001,
       '100.01 / 100 and 90.01 / 90 rejected' as p1002,
       '15 + 25 released, closed, 100 and 89.99 converted, settled, attributed' as positive_checks;
rollback;
