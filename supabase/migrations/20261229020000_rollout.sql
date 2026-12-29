-- Staged rollout: the live version can go to a share of phones while the rest keep the one before.
-- Which phones is decided on the phone, so the server never has to know who anyone is.
alter table public.releases
  add column rollout_percent integer not null default 100 check (rollout_percent between 1 and 100),
  add column fallback_version_id uuid,
  add constraint releases_fallback_fkey
    foreign key (screen, fallback_version_id) references public.layout_versions (screen, id),
  -- Part of the phones need a fallback; all of them must not have one left over.
  add constraint releases_fallback_only_during_rollout
    check ((rollout_percent < 100) = (fallback_version_id is not null));

drop policy "anyone reads the live version, admins read all" on public.layout_versions;
create policy "anyone reads the versions phones show, admins read all" on public.layout_versions
  for select using (
    exists (
      select 1 from public.releases r
      where layout_versions.id in (r.version_id, r.fallback_version_id)
    )
    or (select public.is_admin())
  );

drop function public.publish_layout(text, jsonb, integer);
create function public.publish_layout(
  p_screen text, p_layout jsonb, p_expected_live integer, p_percent integer default 100
) returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  v_id uuid;
  v_number integer;
  v_live integer;
  v_everyone uuid;
begin
  if not public.is_admin() then
    raise exception 'Only admins can publish' using errcode = '42501';
  end if;
  -- Two people publishing at once take turns, so numbers never clash.
  perform pg_advisory_xact_lock(hashtextextended(p_screen, 0));
  -- During a rollout, the version most phones trust is the fallback, not the one on trial.
  select v.number, coalesce(r.fallback_version_id, r.version_id) into v_live, v_everyone
    from public.releases r join public.layout_versions v on v.id = r.version_id
    where r.screen = p_screen;
  if v_live is distinct from p_expected_live then
    raise exception 'Someone else published since you last looked. Check the live version, then publish again.'
      using errcode = 'P0001';
  end if;
  if p_percent < 100 and v_everyone is null then
    raise exception 'The first version has to go to everyone' using errcode = 'P0001';
  end if;
  select coalesce(max(number), 0) + 1 into v_number
    from public.layout_versions where screen = p_screen;
  insert into public.layout_versions (screen, number, layout)
    values (p_screen, v_number, p_layout) returning id into v_id;
  insert into public.releases (screen, version_id, rollout_percent, fallback_version_id)
    values (p_screen, v_id, p_percent, case when p_percent < 100 then v_everyone end)
    on conflict (screen) do update set
      version_id = excluded.version_id,
      rollout_percent = excluded.rollout_percent,
      fallback_version_id = excluded.fallback_version_id,
      updated_at = now();
  return v_number;
end $$;

create function public.set_rollout(p_screen text, p_percent integer, p_expected_live integer)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can change a rollout' using errcode = '42501';
  end if;
  update public.releases r set
      rollout_percent = p_percent,
      fallback_version_id = case when p_percent < 100 then r.fallback_version_id end,
      updated_at = now()
    from public.layout_versions v
    where r.screen = p_screen and v.id = r.version_id and v.number = p_expected_live
      and r.rollout_percent < 100;
  if not found then
    raise exception 'That rollout has already changed. Check the live version, then try again.'
      using errcode = 'P0001';
  end if;
end $$;

create or replace function public.roll_back(p_screen text, p_number integer) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can roll back' using errcode = '42501';
  end if;
  update public.releases r set
      version_id = v.id, rollout_percent = 100, fallback_version_id = null, updated_at = now()
    from public.layout_versions v
    where r.screen = p_screen and v.screen = p_screen and v.number = p_number;
  if not found then
    raise exception 'Version % does not exist', p_number using errcode = 'P0002';
  end if;
end $$;

-- What phones did with each version. One row per phone, version, kind and block, because the
-- results count phones, not taps. It also makes sending the same event twice harmless.
create table public.events (
  device_id uuid not null,
  version_id uuid not null references public.layout_versions (id),
  type text not null check (type in ('view', 'tap', 'add_to_bag')),
  block_id text not null default '' check (length(block_id) <= 100),
  created_at timestamptz not null default now(),
  primary key (version_id, type, device_id, block_id)
);
-- Reached only through the two functions below.
alter table public.events enable row level security;
revoke all on public.events from anon, authenticated;

create function public.record_event(p_device uuid, p_version uuid, p_type text, p_block text)
returns void
language sql security definer set search_path = ''
as $$
  insert into public.events (device_id, version_id, type, block_id)
    values (p_device, p_version, p_type, coalesce(p_block, ''))
    on conflict do nothing
$$;

create function public.version_results(p_screen text)
returns table (number integer, phones bigint, tapped bigint, added bigint)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can see results' using errcode = '42501';
  end if;
  return query
    select v.number,
        count(distinct e.device_id) filter (where e.type = 'view'),
        count(distinct e.device_id) filter (where e.type = 'tap'),
        count(distinct e.device_id) filter (where e.type = 'add_to_bag')
      from public.layout_versions v join public.events e on e.version_id = v.id
      where v.screen = p_screen
      group by v.number;
end $$;

revoke execute on function public.publish_layout, public.set_rollout, public.record_event,
  public.version_results from public, anon;
grant execute on function public.publish_layout, public.set_rollout, public.version_results
  to authenticated;
grant execute on function public.record_event to anon, authenticated;
