-- Read-only. Run as the development database operator before and after 007.
-- No balances, identifiers, contacts or credentials are returned.
select
 exists(select from pg_trigger t join pg_proc f on f.oid=t.tgfoid
   where t.tgrelid='public.records'::regclass and t.tgname='check_funding'
   and t.tgenabled in ('O','A') and f.pronamespace='ops'::regnamespace
   and f.proname='check_funding' and not f.prosecdef
   and f.proconfig @> array['search_path=""']
   and not has_function_privilege('authenticated',f.oid,'execute')
   and not has_function_privilege('anon',f.oid,'execute')) as guard_installed,
 (select count(*) from public.records b where b.kind='budgets'
  and ops.total(b.id,'expenses')+ops.total(b.id,'returns')>ops.total(b.id,'releases')) as overdrawn,
 (select count(*) from public.records po join public.records pr on pr.id=po.parent
  where po.kind='purchase-orders' and (pr.approved is null or po.amount>pr.approved)) as over_approval,
 (select count(*) from public.records b where b.kind='budgets' and b.status='Closed'
  and ops.total(b.id,'expenses')+ops.total(b.id,'returns')<>ops.total(b.id,'releases')) as unbalanced_closed;
