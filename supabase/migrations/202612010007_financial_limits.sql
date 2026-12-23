begin;
-- transact holds the parent row lock through conversion or liquidation.
-- Reject the entire statement, including any parent and history changes.
create function ops.check_funding() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
 if new.kind in ('expenses','returns') then
   if new.amount + ops.total(new.parent,'expenses') + ops.total(new.parent,'returns')
      > ops.total(new.parent,'releases') then
     raise exception 'Exceeds released funds' using errcode='P1001';
   end if;
 elsif new.kind='purchase-orders' and new.parent is not null then
   if not exists(select from public.records where id=new.parent
     and kind='purchase-requests' and approved>=new.amount) then
     raise exception 'Exceeds approval' using errcode='P1002';
   end if;
 end if;
 return new;
end $$;
revoke execute on function ops.check_funding() from public,anon,authenticated;
create trigger check_funding before insert on public.records
for each row execute function ops.check_funding();
commit;
