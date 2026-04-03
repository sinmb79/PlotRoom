do $$
begin
  alter type public.dataset_source_type add value if not exists 'google_sheets';
exception
  when duplicate_object then null;
end $$;

create table if not exists public.data_sources (
  id uuid primary key default gen_random_uuid(),
  dataset_id uuid not null references public.datasets (id) on delete cascade,
  site_id uuid not null references public.sites (id) on delete cascade,
  provider text not null default 'google_sheets',
  source_url text not null,
  fetch_url text not null,
  spreadsheet_id text not null,
  sheet_gid text not null default '0',
  poll_interval_minutes integer not null default 60,
  sync_status text not null default 'pending',
  sync_state text not null default 'idle',
  last_fetched_at timestamptz,
  last_successful_at timestamptz,
  next_fetch_at timestamptz,
  last_hash text,
  last_row_count integer not null default 0,
  consecutive_errors integer not null default 0,
  last_error text,
  sync_started_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint data_sources_dataset_unique unique (dataset_id),
  constraint data_sources_provider_check check (provider in ('google_sheets')),
  constraint data_sources_status_check check (
    sync_status in ('pending', 'active', 'paused', 'error')
  ),
  constraint data_sources_state_check check (
    sync_state in ('idle', 'syncing')
  ),
  constraint data_sources_poll_interval_check check (
    poll_interval_minutes between 10 and 1440
  ),
  constraint data_sources_error_count_check check (consecutive_errors >= 0)
);

create index if not exists data_sources_site_id_idx
  on public.data_sources (site_id);

create index if not exists data_sources_dataset_id_idx
  on public.data_sources (dataset_id);

create index if not exists data_sources_due_fetch_idx
  on public.data_sources (next_fetch_at)
  where sync_status = 'active';

create or replace function public.replace_dataset_contents(
  p_dataset_id uuid,
  p_schema_json jsonb,
  p_source_type public.dataset_source_type,
  p_rows jsonb
)
returns void
language plpgsql
as $$
declare
  row_item jsonb;
  row_index integer := 0;
begin
  update public.datasets
  set schema_json = coalesce(p_schema_json, '{"columns":[]}'::jsonb),
      source_type = p_source_type
  where id = p_dataset_id;

  delete from public.dataset_rows
  where dataset_id = p_dataset_id;

  for row_item in
    select value from jsonb_array_elements(coalesce(p_rows, '[]'::jsonb))
  loop
    insert into public.dataset_rows (
      id,
      dataset_id,
      row_json,
      sort_order
    )
    values (
      gen_random_uuid(),
      p_dataset_id,
      row_item,
      row_index
    );

    row_index := row_index + 1;
  end loop;
end;
$$;

create or replace function public.claim_data_source_sync(
  p_data_source_id uuid
)
returns setof public.data_sources
language plpgsql
as $$
begin
  return query
  update public.data_sources
  set sync_state = 'syncing',
      sync_started_at = now()
  where id = p_data_source_id
    and (
      sync_state = 'idle'
      or sync_started_at < now() - interval '15 minutes'
    )
  returning *;
end;
$$;

drop trigger if exists data_sources_set_updated_at on public.data_sources;
create trigger data_sources_set_updated_at
before update on public.data_sources
for each row
execute function public.set_updated_at();

alter table public.data_sources enable row level security;
alter table public.data_sources force row level security;

drop policy if exists data_sources_owner_all on public.data_sources;
create policy data_sources_owner_all
on public.data_sources
for all
to authenticated
using (
  exists (
    select 1
    from public.sites s
    where s.id = data_sources.site_id
      and s.user_id = auth.uid()
  )
)
with check (
  exists (
    select 1
    from public.sites s
    where s.id = data_sources.site_id
      and s.user_id = auth.uid()
  )
);

drop policy if exists data_sources_public_select on public.data_sources;
create policy data_sources_public_select
on public.data_sources
for select
to anon, authenticated
using (
  exists (
    select 1
    from public.sites s
    where s.id = data_sources.site_id
      and s.is_published = true
  )
);
