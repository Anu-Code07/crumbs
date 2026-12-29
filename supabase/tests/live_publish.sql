-- Run against the real project. Everything is rolled back at the end.
begin;
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'admin@test.invalid'),
  ('00000000-0000-0000-0000-00000000000b', 'visitor@test.invalid');
insert into public.admins values ('00000000-0000-0000-0000-00000000000a');

create function pg_temp.act_as(p_role text, p_user text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_user, 'role', p_role)::text, true);
  perform set_config('role', p_role, true);
end $$;
create function pg_temp.refused(p_sql text) returns boolean language plpgsql as $$
begin
  execute p_sql;
  return false;
exception when insufficient_privilege then return true;
end $$;

do $$
declare a text := '00000000-0000-0000-0000-00000000000a';
        b text := '00000000-0000-0000-0000-00000000000b';
        v uuid;
        old uuid;
begin
  perform pg_temp.act_as('authenticated', a);
  assert public.publish_layout('test', '{"n":1}', null) = 1, 'first version is 1';
  assert public.publish_layout('test', '{"n":2}', 1) = 2, 'second version is 2';
  begin
    perform public.publish_layout('test', '{"n":9}', 1);
    raise exception using errcode = 'P0002', message = 'publishing over an unseen version was allowed';
  exception when sqlstate 'P0001' then null;
  end;
  assert (select count(*) from public.layout_versions where screen = 'test') = 2, 'admin sees all versions';
  assert pg_temp.refused($q$update public.layout_versions set layout = '{}'$q$), 'versions never change';
  assert pg_temp.refused($q$delete from public.layout_versions$q$), 'versions are never deleted';

  perform pg_temp.act_as('anon', null);
  assert (select array_agg(number) from public.layout_versions where screen = 'test') = '{2}', 'phones see only the live version';
  assert pg_temp.refused($q$select created_by from public.layout_versions$q$), 'the author is private';
  assert pg_temp.refused($q$select * from public.admins$q$), 'admins are private';
  assert pg_temp.refused($q$select public.publish_layout('test', '{}', null)$q$), 'a phone cannot publish';

  perform pg_temp.act_as('authenticated', b);
  assert pg_temp.refused($q$select public.publish_layout('test', '{}', null)$q$), 'signing up is not enough to publish';
  assert pg_temp.refused($q$select public.roll_back('test', 1)$q$), 'or to roll back';
  assert pg_temp.refused($q$update public.releases set updated_at = now()$q$), 'or to move the release by hand';
  assert pg_temp.refused($q$insert into public.admins values (auth.uid())$q$), 'or to become an admin';

  perform pg_temp.act_as('authenticated', a);
  perform public.roll_back('test', 1);
  perform pg_temp.act_as('anon', null);
  assert (select array_agg(number) from public.layout_versions where screen = 'test') = '{1}', 'rollback changes what phones see';
  perform pg_temp.act_as('authenticated', a);
  assert public.publish_layout('test', '{"n":3}', 1) = 3, 'publishing after a rollback keeps counting up';

  select id into old from public.layout_versions where screen = 'test' and number = 1;

  -- Version 4 goes to 10% of phones, and version 3 stays on the rest.
  assert public.publish_layout('test', '{"slots":{"top":[{"id":"hero"},{"id":"box","children":[{"id":"offer"}]}]}}', 3, 10) = 4, 'a rollout is a normal version';
  perform pg_temp.act_as('anon', null);
  assert (select array_agg(number order by number) from public.layout_versions where screen = 'test') = '{3,4}', 'phones can read both sides of a rollout, and nothing else';
  assert pg_temp.refused($q$select public.set_rollout('test', 100, 4)$q$), 'a phone cannot widen a rollout';
  assert pg_temp.refused($q$select * from public.events$q$), 'events are private';
  assert pg_temp.refused($q$insert into public.events (device_id, version_id, type) values (gen_random_uuid(), gen_random_uuid(), 'view')$q$), 'events only come in through the function';
  assert pg_temp.refused($q$select * from public.version_results('test')$q$), 'results are private';
  select id into v from public.layout_versions where screen = 'test' and number = 4;
  perform public.record_event(gen_random_uuid(), v, 'view', null);
  perform public.record_event(a::uuid, v, 'view', null);
  perform public.record_event(a::uuid, v, 'view', null);
  perform public.record_event(a::uuid, v, 'tap', 'hero');
  perform public.record_event(a::uuid, v, 'tap', 'offer');
  -- None of these could come from the app, so none may count.
  perform public.record_event(b::uuid, v, 'tap', 'made-up');
  perform public.record_event(b::uuid, v, 'tap', null);
  perform public.record_event(b::uuid, v, 'add_to_bag', 'made-up');
  perform public.record_event(b::uuid, old, 'view', null);

  perform pg_temp.act_as('authenticated', b);
  assert pg_temp.refused($q$select * from public.version_results('test')$q$), 'signing up is not enough to see results';
  assert pg_temp.refused($q$select public.set_rollout('test', 100, 4)$q$), 'or to widen a rollout';

  perform pg_temp.act_as('authenticated', a);
  assert (select (phones, tapped, added) = (2::bigint, 1::bigint, 0::bigint) from public.version_results('test') where number = 4), 'results count phones, not events';
  assert not exists (select 1 from public.version_results('test') where number = 1), 'a replaced version takes no more events';
  assert public.publish_layout('test', '{"n":5}', 4, 20) = 5, 'a second trial replaces the first';
  assert (select f.number from public.releases r join public.layout_versions f on f.id = r.fallback_version_id where r.screen = 'test') = 3, 'and the rest still get the version that was on every phone';
  perform public.set_rollout('test', 50, 5);
  assert (select rollout_percent from public.releases where screen = 'test') = 50, 'a rollout can be widened';
  perform public.set_rollout('test', 100, 5);
  assert (select fallback_version_id from public.releases where screen = 'test') is null, 'and finished';
  begin
    perform public.set_rollout('test', 10, 5);
    raise exception using errcode = 'P0002', message = 'a finished rollout was reopened with nothing to fall back to';
  exception when sqlstate 'P0001' then null;
  end;
  perform public.publish_layout('test', '{"n":6}', 5, 10);
  perform public.roll_back('test', 5);
  assert (select rollout_percent = 100 and fallback_version_id is null from public.releases where screen = 'test'), 'rolling back ends the rollout';
end $$;
reset role;
select 'all database checks passed' as result;
rollback;
