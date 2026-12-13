-- Operator mode, part 3 of 3: row-level security and privileges.
-- Principle: anon reads nothing but published content (get_live_page). Signed-in operators read what they need
-- through RLS. Nobody writes tables directly except drafts, which RLS confines to the operator's own pages.

-- Start from zero for API roles.
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on functions from public, anon, authenticated;

-- RLS on every table.
alter table public.pages enable row level security;
alter table public.operators enable row level security;
alter table public.access_requests enable row level security;
alter table public.page_drafts enable row level security;
alter table public.page_versions enable row level security;
alter table public.live_pages enable row level security;
alter table public.review_requests enable row level security;
alter table public.edit_locks enable row level security;
alter table public.audit_log enable row level security;
alter table public.settings enable row level security;
alter table public.mfa_failures enable row level security;
alter table public.rate_limits enable row level security;
alter table public.notifications enable row level security;
alter table public.form_submissions enable row level security;
alter table public.newsletter_subscribers enable row level security;
alter table public.kv_cache enable row level security;
alter table public.app_secrets enable row level security;

-- Helpers used inside policies run as the caller: allow them, nothing else in private.
grant usage on schema private to authenticated;
grant execute on function private.jwt_operator(boolean), private.jwt_can_write_page(text) to authenticated;

-- Reads for active operators with a 2-step session.
grant select on public.pages, public.operators, public.page_versions, public.live_pages, public.edit_locks, public.settings to authenticated;
create policy pages_read on public.pages for select to authenticated using (true);
create policy operators_read on public.operators for select to authenticated using (private.jwt_operator() is not null);
create policy versions_read on public.page_versions for select to authenticated using (private.jwt_operator() is not null);
create policy live_read on public.live_pages for select to authenticated using (private.jwt_operator() is not null);
create policy locks_read on public.edit_locks for select to authenticated using (private.jwt_operator() is not null);
create policy settings_read on public.settings for select to authenticated using (private.jwt_operator() is not null);

-- Requests: conveners see all, editors see their own.
grant select on public.access_requests, public.review_requests to authenticated;
create policy access_read on public.access_requests for select to authenticated
  using (private.jwt_operator(true) is not null or requested_by = private.jwt_operator());
create policy reviews_read on public.review_requests for select to authenticated
  using (private.jwt_operator(true) is not null or requested_by = private.jwt_operator());

-- Conveners only.
grant select on public.audit_log, public.form_submissions, public.newsletter_subscribers to authenticated;
create policy audit_read on public.audit_log for select to authenticated using (private.jwt_operator(true) is not null);
create policy forms_read on public.form_submissions for select to authenticated using (private.jwt_operator(true) is not null);
create policy newsletter_read on public.newsletter_subscribers for select to authenticated using (private.jwt_operator(true) is not null);

-- Drafts: an operator's own rows, only for pages in their scope, only with a 2-step session, never while frozen.
-- The save-draft function writes with the caller's JWT, so these policies are the second wall behind it.
grant select, insert, update, delete on public.page_drafts to authenticated;
create policy drafts_read on public.page_drafts for select to authenticated
  using (operator_id = private.jwt_operator());
create policy drafts_insert on public.page_drafts for insert to authenticated
  with check (operator_id = private.jwt_operator() and private.jwt_can_write_page(page));
create policy drafts_update on public.page_drafts for update to authenticated
  using (operator_id = private.jwt_operator() and private.jwt_can_write_page(page))
  with check (operator_id = private.jwt_operator() and private.jwt_can_write_page(page));
create policy drafts_delete on public.page_drafts for delete to authenticated
  using (operator_id = private.jwt_operator() and private.jwt_can_write_page(page));

-- mfa_failures, rate_limits, notifications, kv_cache, app_secrets: no policies, so only service_role.

-- Append-only, also for the roles that bypass RLS.
revoke update, delete, truncate on public.page_versions, public.audit_log from public, anon, authenticated, service_role;
do $$ begin
  execute 'revoke update, delete, truncate on public.page_versions, public.audit_log from ' || quote_ident(current_user);
end $$;

-- Functions
grant execute on function public.get_live_page(text) to anon, authenticated;
grant execute on function public.my_operator(), public.admin_overview() to authenticated;
grant execute on function
  public.op_context(uuid, jsonb, text, text), public.op_audit(uuid, jsonb, text, text, jsonb),
  public.op_publish(uuid, jsonb, text, jsonb, int, text), public.op_submit_review(uuid, jsonb, text, jsonb, int, text),
  public.op_decide_review(uuid, jsonb, uuid, boolean, text), public.op_rewind(uuid, jsonb, text, int),
  public.op_claim_lock(uuid, jsonb, text, boolean), public.op_release_lock(uuid, jsonb, text),
  public.op_invite(uuid, jsonb, text, text, text, text[]), public.op_change_role(uuid, jsonb, uuid, text, text[]),
  public.op_request_scope(uuid, jsonb, text), public.op_decide_access(uuid, jsonb, uuid, text),
  public.op_remove_operator(uuid, jsonb, uuid), public.op_revoke_sessions(uuid, jsonb, uuid, uuid, boolean),
  public.op_set_freeze(uuid, jsonb, boolean), public.op_update_settings(uuid, jsonb, int, boolean),
  public.op_verify_chains(uuid, jsonb), public.hit_rate_limit(text, int, int),
  public.ig_token_get(), public.ig_token_set(text)
to service_role;

-- Auth hooks run as supabase_auth_admin.
grant usage on schema public to supabase_auth_admin;
grant execute on function public.hook_access_token(jsonb), public.hook_mfa_verification_attempt(jsonb) to supabase_auth_admin;

-- Realtime presence on private channels ("page:<id>") only for active operators.
do $$ begin
  -- Hosted Supabase: realtime.messages is owned by supabase_realtime_admin with RLS already on.
  begin
    alter table realtime.messages enable row level security;
  exception when insufficient_privilege then
    raise notice 'realtime.messages: RLS already managed by Supabase';
  end;
  create policy operators_presence_read on realtime.messages for select to authenticated using (private.jwt_operator() is not null);
  create policy operators_presence_write on realtime.messages for insert to authenticated with check (private.jwt_operator() is not null);
exception when insufficient_privilege then
  raise notice 'realtime.messages policies skipped: insufficient privilege';
end $$;

