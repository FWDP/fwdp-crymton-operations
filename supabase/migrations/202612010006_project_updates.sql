begin;

-- Keep a dated site diary separate from the current project and its billing.
create table public.project_updates (
  id uuid primary key default gen_random_uuid(),
  project uuid not null references public.records(id),
  author uuid not null default auth.uid() references public.profiles(id),
  recorded_at timestamptz not null default now(),
  stage text not null check (stage in ('Planned','In progress','On hold','Completed')),
  progress integer not null check (progress between 0 and 100),
  note text not null check (length(trim(note)) between 1 and 2000),
  revision integer not null,
  unique(project,revision)
);
alter table public.project_updates enable row level security;
revoke all on public.project_updates from public,anon,authenticated;
grant select on public.project_updates to authenticated;
create policy project_read on public.project_updates for select to authenticated
  using (ops.assigned(project));
create trigger monitor after insert on public.project_updates
  for each row execute function ops.track();

create function public.record_progress(
  project_id uuid, expected_revision integer, percent_done integer,
  next_stage text, update_note text, completion date default null
) returns void language plpgsql security definer set search_path='' as $$
declare p public.records;
begin
  perform ops.allowed(ops.can('edit_project') and ops.assigned(project_id));
  p := ops.related(project_id,'projects');
  perform ops.allowed(p.revision=expected_revision and p.completed is null);
  perform ops.allowed((next_stage='Completed')=(completion is not null));
  perform ops.allowed(completion is null or
    (percent_done=100 and completion between p.day and (now() at time zone 'Asia/Manila')::date));
  perform ops.allowed(next_stage<>'Planned' or percent_done=0);
  insert into public.project_updates(project,stage,progress,note,revision)
    values (p.id,next_stage,percent_done,trim(update_note),p.revision+1);
  update public.records set progress=percent_done, completed=completion,
    status=case when completion is null then 'Active' else 'Completed' end,
    revision=revision+1 where id=p.id;
  insert into public.history(document,status,notes)
    values(p.id,next_stage,percent_done::text||'% · '||trim(update_note));
end $$;
revoke execute on function public.record_progress(uuid,integer,integer,text,text,date) from public,anon;
grant execute on function public.record_progress(uuid,integer,integer,text,text,date) to authenticated;

-- Project edits also use transact. Apply completion rules and keep the timeline
-- consistent even when the percentage is changed through that editor.
create function ops.track_progress_edit() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if new.kind <> 'projects' then return new; end if;
  perform ops.allowed(new.completed is null or
    (new.progress=100 and new.completed <= (now() at time zone 'Asia/Manila')::date));
  if tg_op='UPDATE' and
    (old.progress is distinct from new.progress or old.completed is distinct from new.completed)
  then
    insert into public.project_updates(project,stage,progress,note,revision)
      values (new.id,case when new.completed is not null then 'Completed'
                      when new.progress=0 then 'Planned' else 'In progress' end,
              new.progress,'Updated through project editor',new.revision)
      on conflict(project,revision) do nothing;
  end if;
  return new;
end $$;
revoke execute on function ops.track_progress_edit() from public,anon,authenticated;
create trigger track_progress_edit after insert or update on public.records
  for each row execute function ops.track_progress_edit();

-- Require another administrator to demote or deactivate the current administrator.
create function ops.guard_profile() returns trigger language plpgsql set search_path='' as $$
begin
  if old.id=auth.uid() and (new.role<>old.role or not new.active or new.id<>old.id) then
    raise exception 'A second administrator must change your access';
  end if;
  return new;
end $$;
revoke execute on function ops.guard_profile() from public,anon,authenticated;
create trigger guard_profile before update on public.profiles
  for each row execute function ops.guard_profile();
revoke insert on public.organization,public.roles from authenticated;
revoke update on public.roles,public.profiles,public.organization from authenticated;
grant update(rights) on public.roles to authenticated;
grant update(name,role,active) on public.profiles to authenticated;
grant update(name,address,phone,email) on public.organization to authenticated;
commit;
