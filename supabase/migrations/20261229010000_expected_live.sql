-- Publishing now says which version it expects to replace, so two people can't overwrite each other unseen.
drop function public.publish_layout(text, jsonb);

create function public.publish_layout(p_screen text, p_layout jsonb, p_expected_live integer)
returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  v_id uuid;
  v_number integer;
  v_live integer;
begin
  if not public.is_admin() then
    raise exception 'Only admins can publish' using errcode = '42501';
  end if;
  -- Two people publishing at once take turns, so numbers never clash.
  perform pg_advisory_xact_lock(hashtextextended(p_screen, 0));
  select v.number into v_live
    from public.releases r join public.layout_versions v on v.id = r.version_id
    where r.screen = p_screen;
  if v_live is distinct from p_expected_live then
    raise exception 'Someone else published since you last looked. Check the live version, then publish again.'
      using errcode = 'P0001';
  end if;
  select coalesce(max(number), 0) + 1 into v_number
    from public.layout_versions where screen = p_screen;
  insert into public.layout_versions (screen, number, layout)
    values (p_screen, v_number, p_layout) returning id into v_id;
  insert into public.releases (screen, version_id) values (p_screen, v_id)
    on conflict (screen) do update set version_id = excluded.version_id, updated_at = now();
  return v_number;
end $$;

revoke execute on function public.publish_layout from public, anon;
grant execute on function public.publish_layout to authenticated;
