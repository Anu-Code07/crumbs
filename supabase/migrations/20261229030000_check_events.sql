-- Anyone holding the app's public key can call this, so it only takes events that could be real:
-- for a version phones are getting now, and for a block that version contains. That also caps
-- the rows one device id can add, and closes the results of a version once it is replaced.
create or replace function public.record_event(
  p_device uuid, p_version uuid, p_type text, p_block text
) returns void
language sql security definer set search_path = ''
as $$
  insert into public.events (device_id, version_id, type, block_id)
    select p_device, v.id, p_type, coalesce(p_block, '')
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
