-- Operator mode, part 1 of 3: tables, hash chains and the append-only guarantees.
-- Review before applying. Never run against a live project without a backup.

create extension if not exists pgcrypto with schema extensions;

create schema if not exists private;
revoke all on schema private from public;

-- Raises a typed error. Edge Functions map `message` (the code) to an HTTP status; `detail` is shown to people.
create or replace function private.fail(p_code text, p_message text)
returns void language plpgsql set search_path = '' as $$
begin
  raise exception using errcode = 'P0001', message = p_code, detail = p_message;
end $$;

-- ---------------------------------------------------------------------------------------------------------
-- Pages (ids are also operator scopes; keep in step with supabase/functions/_shared/pages.ts)
create table public.pages (
  id text primary key,
  name text not null
);
insert into public.pages (id, name) values
  ('home', 'Home'), ('programs', 'Programs'), ('events', 'Events'), ('gallery', 'Gallery'),
  ('kit', 'Resource Kit'), ('faq', 'FAQ'), ('join', 'Apply / Join'), ('site', 'Site-wide');

create or replace function private.valid_scopes(p text[]) returns boolean
language sql immutable set search_path = '' as $$
  select p <@ array['home','programs','events','gallery','kit','faq','join','site']::text[]
$$;

-- ---------------------------------------------------------------------------------------------------------
-- Operators: the allowlist.
create table public.operators (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users (id) on delete set null,
  email text not null unique check (email = lower(email) and email ~ '^[a-z0-9._%+-]+@rvce\.edu\.in$'),
  name text not null check (length(name) between 1 and 80),
  role text not null check (role in ('convener', 'editor')),
  scopes text[] not null default '{}' check (private.valid_scopes(scopes)),
  status text not null default 'active' check (status in ('invited', 'active', 'disabled')),
  created_by uuid references public.operators (id),
  created_at timestamptz not null default now(),
  last_sign_in_at timestamptz,
  locked_until timestamptz
);

-- At least two conveners, always. Fires only when a convener is demoted, disabled or deleted.
create or replace function private.keep_two_conveners() returns trigger
language plpgsql set search_path = '' as $$
begin
  if (select count(*) from public.operators where role = 'convener' and status <> 'disabled') < 2 then
    perform private.fail('two_conveners', 'There must always be at least 2 conveners.');
  end if;
  return null;
end $$;

create trigger keep_two_conveners_upd after update of role, status on public.operators
  for each row when (old.role = 'convener' and old.status <> 'disabled' and (new.role <> 'convener' or new.status = 'disabled'))
  execute function private.keep_two_conveners();
create trigger keep_two_conveners_del after delete on public.operators
  for each row when (old.role = 'convener' and old.status <> 'disabled')
  execute function private.keep_two_conveners();

-- ---------------------------------------------------------------------------------------------------------
-- Requests to add operators or change role / scope. Only a different convener can approve.
create table public.access_requests (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('invite', 'role', 'scope')),
  operator_id uuid references public.operators (id) on delete cascade,
  email text not null check (email = lower(email) and email ~ '^[a-z0-9._%+-]+@rvce\.edu\.in$'),
  name text,
  role text not null check (role in ('convener', 'editor')),
  scopes text[] not null default '{}' check (private.valid_scopes(scopes)),
  requested_by uuid not null references public.operators (id),
  approved_by uuid references public.operators (id),
  decided_by uuid references public.operators (id),
  status text not null default 'pending' check (status in ('pending', 'approved', 'declined', 'cancelled')),
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  constraint approver_is_not_requester check (approved_by is null or approved_by <> requested_by)
);
create unique index access_requests_one_pending on public.access_requests (email) where status = 'pending';

-- ---------------------------------------------------------------------------------------------------------
-- Drafts: one per (page, operator).
create table public.page_drafts (
  page text not null references public.pages (id),
  operator_id uuid not null references public.operators (id) on delete cascade,
  content jsonb not null,
  base_version int not null default 0 check (base_version >= 0),
  updated_at timestamptz not null default now(),
  primary key (page, operator_id)
);

-- ---------------------------------------------------------------------------------------------------------
-- Published versions: append-only, hash-chained per page.
create table public.page_versions (
  id uuid primary key default gen_random_uuid(),
  page text not null references public.pages (id),
  version int not null,
  content jsonb not null check (jsonb_typeof(content) = 'object'),
  summary text not null check (length(summary) between 1 and 200),
  published_by uuid not null references public.operators (id),
  approved_by uuid references public.operators (id),
  restored_from int,
  created_at timestamptz not null default now(),
  prev_hash text not null,
  hash text not null,
  unique (page, version)
);

create or replace function private.version_hash(p_prev text, p_page text, p_version int, p_content jsonb, p_by uuid, p_at timestamptz)
returns text language sql stable set search_path = '' as $$
  -- Canonical jsonb text, not a '|'-joined string: a '|' inside a field can't shift where one field ends.
  select encode(extensions.digest(jsonb_build_object(
    'chain', 'page_versions/v2', 'prev', p_prev, 'page', p_page, 'version', p_version, 'content', p_content,
    'by', p_by, 'at', to_char(p_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'))::text, 'sha256'), 'hex')
$$;

create or replace function private.page_versions_chain() returns trigger
language plpgsql set search_path = '' as $$
declare last_v int; last_h text;
begin
  perform pg_advisory_xact_lock(hashtext('page_versions:' || new.page));
  select version, hash into last_v, last_h from public.page_versions where page = new.page order by version desc limit 1;
  new.version := coalesce(last_v, 0) + 1;
  new.prev_hash := coalesce(last_h, repeat('0', 64));
  new.created_at := now();
  new.hash := private.version_hash(new.prev_hash, new.page, new.version, new.content, new.published_by, new.created_at);
  return new;
end $$;
create trigger page_versions_chain before insert on public.page_versions
  for each row execute function private.page_versions_chain();

-- Recomputes a page's chain. Any edited row, gap or reordering shows up as the first broken version.
create or replace function private.verify_page_chain(p_page text)
returns table (ok boolean, checked int, broken_at int)
language plpgsql stable set search_path = '' as $$
declare r record; prev text := repeat('0', 64); expect int := 1; n int := 0;
begin
  for r in select * from public.page_versions where page = p_page order by version loop
    n := n + 1;
    if r.version <> expect or r.prev_hash <> prev
       or r.hash <> private.version_hash(r.prev_hash, r.page, r.version, r.content, r.published_by, r.created_at) then
      return query select false, n, r.version; return;
    end if;
    prev := r.hash; expect := expect + 1;
  end loop;
  return query select true, n, null::int;
end $$;

-- What the public site reads.
create table public.live_pages (
  page text primary key references public.pages (id),
  version_id uuid not null references public.page_versions (id),
  updated_at timestamptz not null default now()
);

-- Editors' submissions waiting for a convener.
create table public.review_requests (
  id uuid primary key default gen_random_uuid(),
  page text not null references public.pages (id),
  content jsonb not null,
  base_version int not null default 0,
  summary text not null check (length(summary) between 1 and 200),
  requested_by uuid not null references public.operators (id),
  approved_by uuid references public.operators (id),
  decided_by uuid references public.operators (id),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'withdrawn')),
  reason text check (length(reason) <= 500),
  version_id uuid references public.page_versions (id),
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  constraint reviewer_is_not_requester check (approved_by is null or approved_by <> requested_by)
);

-- Presence lock: who is editing a page right now. Kept alive by a 60-second heartbeat.
create table public.edit_locks (
  page text primary key references public.pages (id),
  operator_id uuid not null references public.operators (id) on delete cascade,
  expires_at timestamptz not null
);

-- ---------------------------------------------------------------------------------------------------------
-- Security log: append-only, one global hash chain.
create table public.audit_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor uuid references public.operators (id),
  actor_email text,
  action text not null,
  target text,
  ip text,
  user_agent text,
  details jsonb not null default '{}',
  prev_hash text not null,
  hash text not null
);

create or replace function private.audit_hash(p_prev text, p_id bigint, p_at timestamptz, p_actor uuid, p_email text, p_action text, p_target text, p_details jsonb)
returns text language sql stable set search_path = '' as $$
  select encode(extensions.digest(jsonb_build_object(
    'chain', 'audit_log/v2', 'prev', p_prev, 'id', p_id, 'at', to_char(p_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'),
    'actor', p_actor, 'email', p_email, 'action', p_action, 'target', p_target, 'details', p_details)::text, 'sha256'), 'hex')
$$;

create or replace function private.audit_log_chain() returns trigger
language plpgsql set search_path = '' as $$
declare last_h text;
begin
  perform pg_advisory_xact_lock(hashtext('audit_log'));
  select hash into last_h from public.audit_log order by id desc limit 1;
  new.at := now();
  new.prev_hash := coalesce(last_h, repeat('0', 64));
  new.hash := private.audit_hash(new.prev_hash, new.id, new.at, new.actor, new.actor_email, new.action, new.target, new.details);
  return new;
end $$;
create trigger audit_log_chain before insert on public.audit_log
  for each row execute function private.audit_log_chain();

create or replace function private.verify_audit_chain()
returns table (ok boolean, checked int, broken_at bigint)
language plpgsql stable set search_path = '' as $$
declare r record; prev text := repeat('0', 64); n int := 0;
begin
  for r in select * from public.audit_log order by id loop
    n := n + 1;
    if r.prev_hash <> prev or r.hash <> private.audit_hash(r.prev_hash, r.id, r.at, r.actor, r.actor_email, r.action, r.target, r.details) then
      return query select false, n, r.id; return;
    end if;
    prev := r.hash;
  end loop;
  return query select true, n, null::bigint;
end $$;

-- Append-only, for every role: privileges are revoked and a trigger refuses the change even for the
-- table owner and the service role.
create or replace function private.forbid_change() returns trigger
language plpgsql set search_path = '' as $$
begin
  perform private.fail('append_only', tg_table_name || ' is append-only: rows can''t be changed or deleted.');
  return null;
end $$;

create trigger page_versions_append_only before update or delete on public.page_versions
  for each row execute function private.forbid_change();
create trigger page_versions_no_truncate before truncate on public.page_versions
  for each statement execute function private.forbid_change();
create trigger audit_log_append_only before update or delete on public.audit_log
  for each row execute function private.forbid_change();
create trigger audit_log_no_truncate before truncate on public.audit_log
  for each statement execute function private.forbid_change();

-- ---------------------------------------------------------------------------------------------------------
-- Settings (one row).
create table public.settings (
  id boolean primary key default true check (id),
  "freeze" boolean not null default false,
  idle_timeout_minutes int not null default 30 check (idle_timeout_minutes in (15, 30, 60)),
  require_passkey_for_conveners boolean not null default false,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.operators (id)
);
insert into public.settings default values;

-- Wrong 2-step codes, for the 5-then-15-minutes lockout.
create table public.mfa_failures (
  id bigint generated always as identity primary key,
  user_id uuid not null,
  at timestamptz not null default now()
);
create index on public.mfa_failures (user_id, at);

-- Fixed-window rate limits (key = what + who, e.g. "form:ip:1.2.3.4").
create table public.rate_limits (
  key text primary key,
  window_start timestamptz not null,
  hits int not null
);

-- Outbox for emails. Postgres hooks queue here; the notify-dispatch function sends them.
create table public.notifications (
  id bigint generated always as identity primary key,
  kind text not null,
  payload jsonb not null default '{}',
  created_at timestamptz not null default now(),
  sent_at timestamptz,
  error text
);

-- Public forms.
create table public.form_submissions (
  id uuid primary key default gen_random_uuid(),
  form text not null check (length(form) between 1 and 40),
  data jsonb not null check (jsonb_typeof(data) = 'object'),
  created_at timestamptz not null default now()
);
create table public.newsletter_subscribers (
  email text primary key check (email = lower(email) and length(email) <= 254),
  created_at timestamptz not null default now()
);

-- Small server-side cache (Instagram feed) and server secrets (refreshed Instagram token).
create table public.kv_cache (
  key text primary key,
  value jsonb not null,
  expires_at timestamptz not null
);
create table public.app_secrets (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);

-- Private bucket for uploaded images (served through the `image` function).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('content-images', 'content-images', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;
