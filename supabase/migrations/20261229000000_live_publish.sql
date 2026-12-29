-- Who may publish. Rows are added by hand in SQL; no client can write here.
create table public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);

create table public.layout_versions (
  id uuid primary key default gen_random_uuid(),
  screen text not null check (screen ~ '^[a-z][a-z0-9-]{0,40}$'),
  number integer not null check (number > 0),
  layout jsonb not null check (jsonb_typeof(layout) = 'object' and pg_column_size(layout) < 65536),
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (screen, number),
  unique (screen, id)
);

create table public.releases (
  screen text primary key,
  version_id uuid not null,
  updated_at timestamptz not null default now(),
  -- The pair stops a screen from pointing at another screen's version.
  foreign key (screen, version_id) references public.layout_versions (screen, id)
);

-- Security definer, so the check can read admins while clients can't.
create function public.is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.admins where user_id = auth.uid()) $$;

alter table public.admins enable row level security;
alter table public.layout_versions enable row level security;
alter table public.releases enable row level security;

-- Start from nothing: Supabase grants new tables to clients by default.
revoke all on public.admins, public.layout_versions, public.releases from anon, authenticated;
-- created_by stays private, so it is left out here.
grant select (id, screen, number, layout, created_at) on public.layout_versions to anon, authenticated;
grant select on public.releases to anon, authenticated;

create policy "anyone reads releases" on public.releases for select using (true);
create policy "anyone reads the live version, admins read all" on public.layout_versions
  for select using (
    exists (select 1 from public.releases r where r.version_id = layout_versions.id)
    or (select public.is_admin())
  );

-- The only ways to write. Each checks for an admin and then works in one transaction.
create function public.publish_layout(p_screen text, p_layout jsonb) returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  v_id uuid;
  v_number integer;
begin
  if not public.is_admin() then
    raise exception 'Only admins can publish' using errcode = '42501';
  end if;
  -- Two people publishing at once take turns, so numbers never clash.
  perform pg_advisory_xact_lock(hashtextextended(p_screen, 0));
  select coalesce(max(number), 0) + 1 into v_number
    from public.layout_versions where screen = p_screen;
  insert into public.layout_versions (screen, number, layout)
    values (p_screen, v_number, p_layout) returning id into v_id;
  insert into public.releases (screen, version_id) values (p_screen, v_id)
    on conflict (screen) do update set version_id = excluded.version_id, updated_at = now();
  return v_number;
end $$;

create function public.roll_back(p_screen text, p_number integer) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can roll back' using errcode = '42501';
  end if;
  update public.releases r set version_id = v.id, updated_at = now()
    from public.layout_versions v
    where r.screen = p_screen and v.screen = p_screen and v.number = p_number;
  if not found then
    raise exception 'Version % does not exist', p_number using errcode = 'P0002';
  end if;
end $$;

revoke execute on function public.publish_layout, public.roll_back from public, anon;
grant execute on function public.publish_layout, public.roll_back to authenticated;
grant execute on function public.is_admin to anon, authenticated;

alter publication supabase_realtime add table public.releases;
