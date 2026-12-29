-- 1. Fair results. A version that was live for weeks before a rollout had weeks more to collect
-- taps than the one on trial. Events now remember the rollout they happened in, so the two sides
-- can be compared from the moment it started.
alter table public.events
  -- The version on trial at that moment. Null when no rollout was running.
  add column trial_version_id uuid references public.layout_versions (id),
  drop constraint events_pkey,
  -- A phone counts once inside a rollout and once outside it.
  add constraint events_once_per_trial
    unique nulls not distinct (version_id, type, device_id, block_id, trial_version_id);

create or replace function public.record_event(
  p_device uuid, p_version uuid, p_type text, p_block text
) returns void
language sql security definer set search_path = ''
as $$
  insert into public.events (device_id, version_id, type, block_id, trial_version_id)
    select p_device, v.id, p_type, coalesce(p_block, ''),
      case when r.fallback_version_id is not null then r.version_id end
    from public.layout_versions v
    join public.releases r on v.id in (r.version_id, r.fallback_version_id)
    where v.id = p_version
      and case
        when p_type = 'tap' then jsonb_path_exists(
          v.layout, '$.slots.**.id ? (@ == $id)', jsonb_build_object('id', p_block))
        else p_block is null
      end
    on conflict do nothing
$$;

-- While a rollout runs, its two versions count only what happened in it. Others count everything.
create or replace function public.version_results(p_screen text)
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
      from public.layout_versions v
      join public.events e on e.version_id = v.id
      left join public.releases r
        on r.fallback_version_id is not null and v.id in (r.version_id, r.fallback_version_id)
      where v.screen = p_screen
        and (r.screen is null or e.trial_version_id = r.version_id)
      group by v.number;
end $$;

-- 2. One lock for every change to a release. Only publish_layout took it, so a publish could read
-- the live version, miss a rollback that landed just after, and overwrite it.
create or replace function public.set_rollout(
  p_screen text, p_percent integer, p_expected_live integer
) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can change a rollout' using errcode = '42501';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(p_screen, 0));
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
  perform pg_advisory_xact_lock(hashtextextended(p_screen, 0));
  update public.releases r set
      version_id = v.id, rollout_percent = 100, fallback_version_id = null, updated_at = now()
    from public.layout_versions v
    where r.screen = p_screen and v.screen = p_screen and v.number = p_number;
  if not found then
    raise exception 'Version % does not exist', p_number using errcode = 'P0002';
  end if;
end $$;
