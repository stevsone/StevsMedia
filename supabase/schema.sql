-- StevsMedia shared account library & cross-device StevsMedia Connect (run in Supabase SQL Editor).
create table if not exists public.user_library (
  user_id uuid primary key references auth.users (id) on delete cascade,
  favorites text[] not null default '{}',
  playlists jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.user_library enable row level security;

drop policy if exists "Users can read their own StevsMedia library" on public.user_library;
create policy "Users can read their own StevsMedia library"
  on public.user_library for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can create their own StevsMedia library" on public.user_library;
create policy "Users can create their own StevsMedia library"
  on public.user_library for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own StevsMedia library" on public.user_library;
create policy "Users can update their own StevsMedia library"
  on public.user_library for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Online devices per account (presence + device list for StevsMedia Connect)
create table if not exists public.user_devices (
  device_id text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  label text not null,
  kind text not null default 'web',
  last_seen_at timestamptz not null default now()
);

create index if not exists user_devices_user_idx on public.user_devices (user_id, last_seen_at desc);

alter table public.user_devices enable row level security;

drop policy if exists "Users manage their own StevsMedia devices" on public.user_devices;
create policy "Users manage their own StevsMedia devices"
  on public.user_devices for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Single authoritative playback state + remote command bus per account (Spotify Connect style)
create table if not exists public.playback_state (
  user_id uuid primary key references auth.users (id) on delete cascade,
  active_device_id text not null default '',
  active_device_label text not null default '',
  active_device_kind text not null default 'web',
  track_id text,
  track_title text,
  track_artist text,
  track_cover text,
  track_album text,
  duration_sec double precision not null default 0,
  position_sec double precision not null default 0,
  position_updated_at timestamptz not null default now(),
  is_playing boolean not null default false,
  volume double precision not null default 0.85,
  shuffle_mode integer not null default 0,
  repeat_mode integer not null default 0,
  queue_ids text[] not null default '{}',
  command_id text,
  command_type text,
  command_payload jsonb not null default '{}'::jsonb,
  command_by_device text,
  updated_at timestamptz not null default now()
);

alter table public.playback_state enable row level security;

drop policy if exists "Users manage their own StevsMedia playback state" on public.playback_state;
create policy "Users manage their own StevsMedia playback state"
  on public.playback_state for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Explicit least-privilege grants (deny anon/public completely, allow authenticated with RLS)
revoke all on public.user_library from anon, public;
revoke all on public.user_devices from anon, public;
revoke all on public.playback_state from anon, public;

grant usage on schema public to authenticated;
grant select, insert, update, delete on public.user_library to authenticated;
grant select, insert, update, delete on public.user_devices to authenticated;
grant select, insert, update, delete on public.playback_state to authenticated;

-- Strict input & payload size bounds (anti-abuse / anti-DoS hardening)
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'user_library_favorites_limit') then
    alter table public.user_library add constraint user_library_favorites_limit check (cardinality(favorites) <= 2000);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'user_library_playlists_size') then
    alter table public.user_library add constraint user_library_playlists_size check (octet_length(playlists::text) <= 250000);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'user_devices_id_len') then
    alter table public.user_devices add constraint user_devices_id_len check (char_length(device_id) between 3 and 120);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'user_devices_label_len') then
    alter table public.user_devices add constraint user_devices_label_len check (char_length(label) between 1 and 80);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'user_devices_kind_enum') then
    alter table public.user_devices add constraint user_devices_kind_enum check (kind in ('mobile', 'mac', 'windows', 'web'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'playback_state_bounds') then
    alter table public.playback_state add constraint playback_state_bounds check (
      volume >= 0 and volume <= 1
      and position_sec >= 0 and position_sec <= 86400
      and duration_sec >= 0 and duration_sec <= 86400
      and shuffle_mode in (0, 1, 2)
      and repeat_mode in (0, 1, 2)
      and cardinality(queue_ids) <= 100
      and (command_type is null or command_type in ('toggle', 'play', 'pause', 'seek', 'next', 'prev', 'volume', 'transfer', 'load'))
      and char_length(coalesce(track_title, '')) <= 200
      and char_length(coalesce(track_artist, '')) <= 200
      and octet_length(coalesce(command_payload, '{}'::jsonb)::text) <= 4096
    );
  end if;
end $$;

alter table public.playback_state replica identity full;
alter table public.user_devices replica identity full;

-- Enable Supabase Realtime for instant cross-device handoff & remote controls
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'playback_state'
  ) then
    alter publication supabase_realtime add table public.playback_state;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'user_devices'
  ) then
    alter publication supabase_realtime add table public.user_devices;
  end if;
end $$;

-- ============================================================================
-- StevsMedia Shield v1.5.0: Global Emergency Breach Lockdown & Session Revocation
-- ============================================================================
-- Read-only security broadcast row (id = 1). ONLY project owner (admin /
-- Supabase SQL Editor) can update this table. Every desktop, web, iOS & Android
-- client subscribes via Realtime and immediately ejects + wipes all accounts
-- within ~1 second if lockdown_active = true or min_valid_iat is bumped.
create table if not exists public.security_status (
  id integer primary key default 1 check (id = 1),
  lockdown_active boolean not null default false,
  min_valid_iat timestamptz not null default '2026-01-01T00:00:00Z',
  min_app_version text not null default '1.5.0',
  notice text not null default '',
  updated_at timestamptz not null default now()
);

insert into public.security_status (id, lockdown_active, min_valid_iat, min_app_version, notice)
values (1, false, '2026-01-01T00:00:00Z', '1.5.0', '')
on conflict (id) do nothing;

alter table public.security_status enable row level security;

drop policy if exists "Public read-only StevsMedia Shield status" on public.security_status;
create policy "Public read-only StevsMedia Shield status"
  on public.security_status for select to anon, authenticated
  using (id = 1);

-- Strictly read-only for clients: ZERO write/update/delete permissions!
revoke all on public.security_status from anon, authenticated, public;
grant usage on schema public to anon, authenticated;
grant select on public.security_status to anon, authenticated;

alter table public.security_status replica identity full;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'security_status'
  ) then
    alter publication supabase_realtime add table public.security_status;
  end if;
end $$;
