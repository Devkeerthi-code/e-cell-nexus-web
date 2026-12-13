-- Phase 4: automatic pictures.
-- media_cache holds one row per picture source (keyed by the SHA-256 of its canonical form, see _shared/media.ts).
-- The resolver writes it; the public reads it only through get_live_page, merged with the published content.

create table public.media_cache (
  source_hash text primary key check (source_hash ~ '^[0-9a-f]{64}$'),
  source jsonb not null,
  resolved jsonb not null,
  status text not null check (status in ('ok', 'stale', 'gone', 'error')),
  -- When the stored files last changed: a refresh that finds the same image keeps them.
  image_hash text,
  attempts int not null default 0,
  checked_at timestamptz not null default now(),
  next_check_at timestamptz not null default now() + interval '6 hours',
  last_ok_at timestamptz
);
create index media_cache_next_check on public.media_cache (next_check_at);
alter table public.media_cache enable row level security;
-- No policies: only the service role (Edge Functions) reads or writes it directly.

-- Public bucket for our own copies of every picture. Paths: m/<source hash>/<image hash>/<width>.<ext>.
-- Files are never deleted by the app, so a published or rewound version can always load what it references.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 20971520, array['image/avif', 'image/webp', 'image/jpeg', 'image/png', 'video/mp4'])
on conflict (id) do nothing;

-- Published content plus the newest resolution of every picture it references, in one round trip.
-- Statuses change after publishing (a post deleted on Instagram becomes "gone"), so they're read live.
create or replace function public.get_live_page(p_page text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'version', v.version,
    'content', v.content,
    'media', coalesce((
      select jsonb_object_agg(c.source_hash, c.resolved)
      from public.media_cache c
      where c.source_hash in (select h #>> '{}' from jsonb_path_query(v.content, 'lax $.**.sourceHash') h)
    ), '{}'::jsonb))
  from public.live_pages l join public.page_versions v on v.id = l.version_id where l.page = p_page
$$;

-- Instagram connection health, for the conveners' banner. Written by the resolver and the refresh jobs.
create or replace function public.ig_status_set(p_status text) returns void
language sql security definer set search_path = '' as $$
  insert into public.app_secrets (key, value, updated_at) values ('instagram_status', p_status, now())
  on conflict (key) do update set value = excluded.value, updated_at = now()
$$;

-- What the Security page shows: the Instagram connection state and every cache row that needs attention.
create or replace function public.media_overview() returns jsonb
language sql stable security definer set search_path = '' as $$
  select case when private.jwt_operator(true) is null then null else jsonb_build_object(
    'instagram', coalesce((select jsonb_build_object('status', value, 'at', updated_at) from public.app_secrets where key = 'instagram_status'), '{"status":"unknown"}'::jsonb),
    'counts', (select coalesce(jsonb_object_agg(status, n), '{}'::jsonb) from (select status, count(*) n from public.media_cache group by status) s)
  ) end
$$;

-- The 6-hourly refresh takes the oldest rows first.
create or replace function public.media_due(p_limit int) returns setof public.media_cache
language sql stable security definer set search_path = '' as $$
  select * from public.media_cache where next_check_at <= now() order by next_check_at limit p_limit
$$;

revoke all on function public.ig_status_set(text), public.media_due(int) from public, anon, authenticated;
grant execute on function public.ig_status_set(text), public.media_due(int) to service_role;
grant execute on function public.media_overview() to authenticated;
-- Re-grant after replacing get_live_page.
grant execute on function public.get_live_page(text) to anon, authenticated;
