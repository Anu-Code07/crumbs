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
end $$;
reset role;
select 'all database checks passed' as result;
rollback;
