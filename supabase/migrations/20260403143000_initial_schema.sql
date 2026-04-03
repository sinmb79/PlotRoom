create extension if not exists "pgcrypto";
create extension if not exists "citext";

do $$
begin
  create type public.block_type as enum (
    'profile_header',
    'text',
    'stat_cards',
    'line_chart',
    'bar_chart',
    'data_table',
    'guestbook'
  );
exception
  when duplicate_object then null;
end $$;

do $$
begin
  create type public.dataset_source_type as enum ('manual', 'csv');
exception
  when duplicate_object then null;
end $$;

do $$
begin
  create type public.guestbook_entry_status as enum ('published', 'hidden', 'reported');
exception
  when duplicate_object then null;
end $$;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.sync_site_published_at()
returns trigger
language plpgsql
as $$
begin
  if new.is_published then
    new.published_at = coalesce(new.published_at, now());
  else
    new.published_at = null;
  end if;

  return new;
end;
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (
    id,
    username,
    display_name
  )
  values (
    new.id,
    'user_' || replace(substr(new.id::text, 1, 8), '-', ''),
    coalesce(
      nullif(new.raw_user_meta_data ->> 'display_name', ''),
      nullif(split_part(new.email, '@', 1), ''),
      'New User'
    )
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username citext not null unique,
  display_name text not null,
  avatar_url text,
  bio text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_username_format check (username ~ '^[a-z0-9_]{3,24}$'),
  constraint profiles_display_name_length check (char_length(display_name) between 1 and 60),
  constraint profiles_bio_length check (bio is null or char_length(bio) <= 280)
);

create table if not exists public.themes (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  description text,
  preset_json jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint themes_code_format check (code ~ '^[a-z0-9-]{3,40}$'),
  constraint themes_name_length check (char_length(name) between 1 and 60),
  constraint themes_preset_is_object check (jsonb_typeof(preset_json) = 'object')
);

create table if not exists public.sites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  subtitle text,
  slug citext not null unique,
  theme_id uuid not null references public.themes (id),
  is_published boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint sites_title_length check (char_length(title) between 1 and 80),
  constraint sites_subtitle_length check (subtitle is null or char_length(subtitle) <= 160),
  constraint sites_slug_format check (slug ~ '^[a-z0-9-]{3,40}$')
);

create table if not exists public.pages (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references public.sites (id) on delete cascade,
  title text not null,
  slug citext not null,
  is_home boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint pages_title_length check (char_length(title) between 1 and 80),
  constraint pages_slug_format check (slug ~ '^[a-z0-9-]{1,40}$'),
  constraint pages_sort_order_positive check (sort_order >= 0),
  constraint pages_site_slug_unique unique (site_id, slug)
);

create table if not exists public.blocks (
  id uuid primary key default gen_random_uuid(),
  page_id uuid not null references public.pages (id) on delete cascade,
  block_type public.block_type not null,
  title text not null default '',
  config_json jsonb not null default '{}'::jsonb,
  sort_order integer not null default 0,
  is_visible boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint blocks_title_length check (char_length(title) <= 80),
  constraint blocks_config_is_object check (jsonb_typeof(config_json) = 'object'),
  constraint blocks_sort_order_positive check (sort_order >= 0)
);

create table if not exists public.datasets (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references public.sites (id) on delete cascade,
  name text not null,
  schema_json jsonb not null default '{"columns":[]}'::jsonb,
  source_type public.dataset_source_type not null default 'manual',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint datasets_name_length check (char_length(name) between 1 and 80),
  constraint datasets_schema_is_object check (jsonb_typeof(schema_json) = 'object')
);

create table if not exists public.dataset_rows (
  id uuid primary key default gen_random_uuid(),
  dataset_id uuid not null references public.datasets (id) on delete cascade,
  row_json jsonb not null default '{}'::jsonb,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint dataset_rows_row_is_object check (jsonb_typeof(row_json) = 'object'),
  constraint dataset_rows_sort_order_positive check (sort_order >= 0)
);

create table if not exists public.guestbook_entries (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references public.sites (id) on delete cascade,
  author_name text not null,
  content text not null,
  status public.guestbook_entry_status not null default 'published',
  honeypot text not null default '',
  ip_hash text,
  hidden_by uuid references public.profiles (id) on delete set null,
  hidden_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint guestbook_author_name_length check (char_length(btrim(author_name)) between 1 and 40),
  constraint guestbook_content_length check (char_length(btrim(content)) between 1 and 500),
  constraint guestbook_honeypot_length check (char_length(honeypot) <= 200)
);

create index if not exists sites_user_id_idx on public.sites (user_id);
create index if not exists sites_theme_id_idx on public.sites (theme_id);
create index if not exists pages_site_id_idx on public.pages (site_id);
create index if not exists pages_site_sort_order_idx on public.pages (site_id, sort_order);
create index if not exists blocks_page_id_idx on public.blocks (page_id);
create index if not exists blocks_page_sort_order_idx on public.blocks (page_id, sort_order);
create index if not exists datasets_site_id_idx on public.datasets (site_id);
create index if not exists dataset_rows_dataset_id_idx on public.dataset_rows (dataset_id);
create index if not exists dataset_rows_dataset_sort_order_idx on public.dataset_rows (dataset_id, sort_order);
create index if not exists guestbook_entries_site_id_idx on public.guestbook_entries (site_id);
create index if not exists guestbook_entries_hidden_by_idx on public.guestbook_entries (hidden_by);
create unique index if not exists pages_single_home_idx on public.pages (site_id) where is_home = true;
create index if not exists guestbook_entries_published_site_created_idx
  on public.guestbook_entries (site_id, created_at desc)
  where status = 'published';

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
before update on public.profiles
for each row
execute function public.set_updated_at();

drop trigger if exists themes_set_updated_at on public.themes;
create trigger themes_set_updated_at
before update on public.themes
for each row
execute function public.set_updated_at();

drop trigger if exists sites_set_updated_at on public.sites;
create trigger sites_set_updated_at
before update on public.sites
for each row
execute function public.set_updated_at();

drop trigger if exists sites_sync_published_at on public.sites;
create trigger sites_sync_published_at
before insert or update on public.sites
for each row
execute function public.sync_site_published_at();

drop trigger if exists pages_set_updated_at on public.pages;
create trigger pages_set_updated_at
before update on public.pages
for each row
execute function public.set_updated_at();

drop trigger if exists blocks_set_updated_at on public.blocks;
create trigger blocks_set_updated_at
before update on public.blocks
for each row
execute function public.set_updated_at();

drop trigger if exists datasets_set_updated_at on public.datasets;
create trigger datasets_set_updated_at
before update on public.datasets
for each row
execute function public.set_updated_at();

drop trigger if exists dataset_rows_set_updated_at on public.dataset_rows;
create trigger dataset_rows_set_updated_at
before update on public.dataset_rows
for each row
execute function public.set_updated_at();

drop trigger if exists guestbook_entries_set_updated_at on public.guestbook_entries;
create trigger guestbook_entries_set_updated_at
before update on public.guestbook_entries
for each row
execute function public.set_updated_at();

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row
execute function public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.profiles force row level security;

alter table public.themes enable row level security;
alter table public.themes force row level security;

alter table public.sites enable row level security;
alter table public.sites force row level security;

alter table public.pages enable row level security;
alter table public.pages force row level security;

alter table public.blocks enable row level security;
alter table public.blocks force row level security;

alter table public.datasets enable row level security;
alter table public.datasets force row level security;

alter table public.dataset_rows enable row level security;
alter table public.dataset_rows force row level security;

alter table public.guestbook_entries enable row level security;
alter table public.guestbook_entries force row level security;

drop policy if exists profiles_public_select on public.profiles;
create policy profiles_public_select
on public.profiles
for select
to anon, authenticated
using (true);

drop policy if exists profiles_owner_insert on public.profiles;
create policy profiles_owner_insert
on public.profiles
for insert
to authenticated
with check (auth.uid() = id);

drop policy if exists profiles_owner_update on public.profiles;
create policy profiles_owner_update
on public.profiles
for update
to authenticated
using (auth.uid() = id)
with check (auth.uid() = id);

drop policy if exists themes_public_select on public.themes;
create policy themes_public_select
on public.themes
for select
to anon, authenticated
using (true);

drop policy if exists sites_public_select on public.sites;
create policy sites_public_select
on public.sites
for select
to anon, authenticated
using (is_published = true);

drop policy if exists sites_owner_all on public.sites;
create policy sites_owner_all
on public.sites
for all
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists pages_public_select on public.pages;
create policy pages_public_select
on public.pages
for select
to anon, authenticated
using (
  exists (
    select 1
    from public.sites s
    where s.id = pages.site_id
      and s.is_published = true
  )
);

drop policy if exists pages_owner_all on public.pages;
create policy pages_owner_all
on public.pages
for all
to authenticated
using (
  exists (
    select 1
    from public.sites s
    where s.id = pages.site_id
      and s.user_id = auth.uid()
  )
)
with check (
  exists (
    select 1
    from public.sites s
    where s.id = pages.site_id
      and s.user_id = auth.uid()
  )
);

drop policy if exists blocks_public_select on public.blocks;
create policy blocks_public_select
on public.blocks
for select
to anon, authenticated
using (
  exists (
    select 1
    from public.pages p
    join public.sites s on s.id = p.site_id
    where p.id = blocks.page_id
      and s.is_published = true
  )
);

drop policy if exists blocks_owner_all on public.blocks;
create policy blocks_owner_all
on public.blocks
for all
to authenticated
using (
  exists (
    select 1
    from public.pages p
    join public.sites s on s.id = p.site_id
    where p.id = blocks.page_id
      and s.user_id = auth.uid()
  )
)
with check (
  exists (
    select 1
    from public.pages p
    join public.sites s on s.id = p.site_id
    where p.id = blocks.page_id
      and s.user_id = auth.uid()
  )
);

drop policy if exists datasets_public_select on public.datasets;
create policy datasets_public_select
on public.datasets
for select
to anon, authenticated
using (
  exists (
    select 1
    from public.sites s
    where s.id = datasets.site_id
      and s.is_published = true
  )
);

drop policy if exists datasets_owner_all on public.datasets;
create policy datasets_owner_all
on public.datasets
for all
to authenticated
using (
  exists (
    select 1
    from public.sites s
    where s.id = datasets.site_id
      and s.user_id = auth.uid()
  )
)
with check (
  exists (
    select 1
    from public.sites s
    where s.id = datasets.site_id
      and s.user_id = auth.uid()
  )
);

drop policy if exists dataset_rows_public_select on public.dataset_rows;
create policy dataset_rows_public_select
on public.dataset_rows
for select
to anon, authenticated
using (
  exists (
    select 1
    from public.datasets d
    join public.sites s on s.id = d.site_id
    where d.id = dataset_rows.dataset_id
      and s.is_published = true
  )
);

drop policy if exists dataset_rows_owner_all on public.dataset_rows;
create policy dataset_rows_owner_all
on public.dataset_rows
for all
to authenticated
using (
  exists (
    select 1
    from public.datasets d
    join public.sites s on s.id = d.site_id
    where d.id = dataset_rows.dataset_id
      and s.user_id = auth.uid()
  )
)
with check (
  exists (
    select 1
    from public.datasets d
    join public.sites s on s.id = d.site_id
    where d.id = dataset_rows.dataset_id
      and s.user_id = auth.uid()
  )
);

drop policy if exists guestbook_public_select on public.guestbook_entries;
create policy guestbook_public_select
on public.guestbook_entries
for select
to anon, authenticated
using (
  status = 'published'
  and exists (
    select 1
    from public.sites s
    where s.id = guestbook_entries.site_id
      and s.is_published = true
  )
);

drop policy if exists guestbook_public_insert on public.guestbook_entries;
create policy guestbook_public_insert
on public.guestbook_entries
for insert
to anon, authenticated
with check (
  char_length(btrim(author_name)) between 1 and 40
  and char_length(btrim(content)) between 1 and 500
  and exists (
    select 1
    from public.sites s
    where s.id = guestbook_entries.site_id
      and s.is_published = true
  )
);

drop policy if exists guestbook_owner_all on public.guestbook_entries;
create policy guestbook_owner_all
on public.guestbook_entries
for all
to authenticated
using (
  exists (
    select 1
    from public.sites s
    where s.id = guestbook_entries.site_id
      and s.user_id = auth.uid()
  )
)
with check (
  exists (
    select 1
    from public.sites s
    where s.id = guestbook_entries.site_id
      and s.user_id = auth.uid()
  )
);

insert into public.themes (code, name, description, preset_json)
values
  (
    'classic-home',
    'Classic Home',
    'Soft pastel minihome mood with light borders and diary energy.',
    '{
      "surface":"cream",
      "accent":"sky",
      "font":"system-sans",
      "radius":"medium",
      "shadow":"soft"
    }'::jsonb
  ),
  (
    'data-profile',
    'Data Profile',
    'Clean profile layout focused on KPIs, charts, and structured records.',
    '{
      "surface":"white",
      "accent":"teal",
      "font":"system-sans",
      "radius":"large",
      "shadow":"light"
    }'::jsonb
  ),
  (
    'project-showcase',
    'Project Showcase',
    'Editorial layout for side projects, changelogs, and progress tracking.',
    '{
      "surface":"stone",
      "accent":"amber",
      "font":"system-sans",
      "radius":"large",
      "shadow":"medium"
    }'::jsonb
  )
on conflict (code) do update
set
  name = excluded.name,
  description = excluded.description,
  preset_json = excluded.preset_json,
  updated_at = now();
