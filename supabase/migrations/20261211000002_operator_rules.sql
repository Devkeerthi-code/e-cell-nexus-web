-- Operator mode, part 2 of 3: the rules. Every write goes through an Edge Function, which calls one of the
-- op_* functions below with the caller's verified identity (p_actor = auth user id) and JWT facts
-- (p_auth = {aal, amr, session_id, ip, ua}). Each op_* re-checks everything, so the database is a second wall.
-- op_* functions are executable only by service_role (see part 3).

-- ---------------------------------------------------------------------------------------------------------
-- Audit
create or replace function private.audit(p_actor uuid, p_action text, p_target text, p_details jsonb, p_auth jsonb, p_email text default null)
returns void language sql security definer set search_path = '' as $$
  insert into public.audit_log (actor, actor_email, action, target, details, ip, user_agent)
  values (p_actor, coalesce(p_email, (select email from public.operators where id = p_actor)), p_action, p_target,
          coalesce(p_details, '{}'), left(p_auth ->> 'ip', 64), left(p_auth ->> 'ua', 300))
$$;

create or replace function private.enqueue(p_kind text, p_payload jsonb)
returns void language sql security definer set search_path = '' as $$
  insert into public.notifications (kind, payload) values (p_kind, p_payload)
$$;

-- ---------------------------------------------------------------------------------------------------------
-- The gate. p_need: 'read' | 'write' | 'sensitive'.
create or replace function private.op_assert(
  p_actor uuid, p_auth jsonb, p_need text,
  p_convener boolean default false, p_page text default null, p_allow_frozen boolean default false
) returns public.operators
language plpgsql security definer set search_path = '' as $$
declare
  op public.operators;
  s public.settings;
  sess_created timestamptz;
  step_ts double precision;
  window_s int;
begin
  select * into op from public.operators where user_id = p_actor;
  if op.id is null or op.status <> 'active' then
    perform private.fail('not_operator', 'This account isn''t on the operator list.');
  end if;
  if coalesce(p_auth ->> 'aal', '') <> 'aal2' then
    perform private.fail('mfa_required', 'Confirm a 2-step verification code first.');
  end if;
  select created_at into sess_created from auth.sessions
    where id = nullif(p_auth ->> 'session_id', '')::uuid and user_id = p_actor;
  if sess_created is null then
    perform private.fail('session_revoked', 'This session was signed out. Sign in again.');
  end if;
  if sess_created < now() - interval '8 hours' then
    perform private.fail('session_expired', 'Sessions last 8 hours at most. Sign in again.');
  end if;
  if p_convener and op.role <> 'convener' then
    perform private.fail('forbidden', 'Only conveners can do this.');
  end if;
  if p_page is not null then
    if not exists (select 1 from public.pages where id = p_page) then
      perform private.fail('bad_request', 'Unknown page.');
    end if;
    if op.role <> 'convener' and not (p_page = any (op.scopes)) then
      perform private.fail('out_of_scope', 'This page is outside your access.');
    end if;
  end if;
  select * into s from public.settings where id;
  if p_need in ('write', 'sensitive') and s."freeze" and not p_allow_frozen then
    perform private.fail('frozen', 'Editing is frozen. Nobody can save, publish or rewind until a convener unfreezes it.');
  end if;
  if p_need = 'sensitive' then
    if op.locked_until > now() then
      perform private.fail('locked', 'Too many wrong codes. Sensitive actions are locked for 15 minutes and the conveners have been alerted.');
    end if;
    -- "Conveners must use a passkey": WebAuthn isn't available, so conveners must re-verify for every action.
    window_s := case when s.require_passkey_for_conveners and op.role = 'convener' then 60 else 300 end;
    select max((e ->> 'timestamp')::double precision) into step_ts
      from jsonb_array_elements(coalesce(p_auth -> 'amr', '[]'::jsonb)) e
      where e ->> 'method' in ('totp', 'webauthn', 'phone');
    if step_ts is null or step_ts < extract(epoch from now()) - window_s then
      perform private.fail('step_up_required', 'Confirm it''s you with a fresh 2-step code.');
    end if;
  end if;
  return op;
end $$;

create or replace function private.op_name(p uuid) returns text
language sql stable security definer set search_path = '' as $$ select name from public.operators where id = p $$;

create or replace function private.live_version(p_page text) returns int
language sql stable security definer set search_path = '' as $$
  select coalesce((select v.version from public.live_pages l join public.page_versions v on v.id = l.version_id where l.page = p_page), 0)
$$;

-- Publishes content as a new version and points the live page at it. Caller has already authorised.
create or replace function private.publish_version(p_page text, p_content jsonb, p_summary text, p_by uuid, p_approved_by uuid, p_restored_from int)
returns public.page_versions language plpgsql security definer set search_path = '' as $$
declare v public.page_versions;
begin
  insert into public.page_versions (page, content, summary, published_by, approved_by, restored_from, prev_hash, hash)
  values (p_page, p_content, left(coalesce(nullif(trim(p_summary), ''), 'Published ' || p_page), 200), p_by, p_approved_by, p_restored_from, '', '')
  returning * into v;
  insert into public.live_pages (page, version_id, updated_at) values (p_page, v.id, now())
  on conflict (page) do update set version_id = excluded.version_id, updated_at = now();
  return v;
end $$;

create or replace function private.conflict(p_page text, p_base int) returns void
language plpgsql security definer set search_path = '' as $$
declare v record;
begin
  select pv.version, pv.created_at, o.name into v
    from public.live_pages l join public.page_versions pv on pv.id = l.version_id join public.operators o on o.id = pv.published_by
    where l.page = p_page;
  if coalesce(v.version, 0) <> p_base then
    raise exception using errcode = 'P0001', message = 'conflict',
      detail = json_build_object('liveVersion', v.version, 'publishedBy', v.name, 'publishedAt', v.created_at)::text;
  end if;
end $$;

-- ---------------------------------------------------------------------------------------------------------
-- Content
create or replace function public.op_context(p_actor uuid, p_auth jsonb, p_page text default null, p_need text default 'read')
returns jsonb language plpgsql security definer set search_path = '' as $$
declare op public.operators;
begin
  op := private.op_assert(p_actor, p_auth, p_need, false, p_page);
  return jsonb_build_object('operator', to_jsonb(op), 'settings', (select to_jsonb(s) from public.settings s where id));
end $$;

create or replace function public.op_audit(p_actor uuid, p_auth jsonb, p_action text, p_target text, p_details jsonb default '{}')
returns void language plpgsql security definer set search_path = '' as $$
declare op public.operators;
begin
  op := private.op_assert(p_actor, p_auth, 'read');
  -- Autosave would flood the log: one "draft saved" line per operator and page every 10 minutes.
  if p_action = 'draft.saved' and exists (
    select 1 from public.audit_log where actor = op.id and action = p_action and target = p_target and at > now() - interval '10 minutes'
  ) then return; end if;
  perform private.audit(op.id, p_action, p_target, p_details, p_auth);
end $$;

create or replace function public.op_publish(p_actor uuid, p_auth jsonb, p_page text, p_content jsonb, p_base int, p_summary text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare op public.operators; v public.page_versions;
begin
  op := private.op_assert(p_actor, p_auth, 'sensitive', true, p_page);
  perform pg_advisory_xact_lock(hashtext('publish:' || p_page));
  perform private.conflict(p_page, p_base);
  v := private.publish_version(p_page, p_content, p_summary, op.id, null, null);
  delete from public.page_drafts where page = p_page and operator_id = op.id;
  perform private.audit(op.id, 'page.published', p_page, jsonb_build_object('version', v.version, 'summary', v.summary), p_auth);
  return jsonb_build_object('version', v.version, 'id', v.id, 'hash', v.hash);
end $$;

create or replace function public.op_submit_review(p_actor uuid, p_auth jsonb, p_page text, p_content jsonb, p_base int, p_summary text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare op public.operators; rid uuid;
begin
  op := private.op_assert(p_actor, p_auth, 'write', false, p_page);
  update public.review_requests set status = 'withdrawn', decided_at = now(), decided_by = op.id
    where page = p_page and requested_by = op.id and status = 'pending';
  insert into public.review_requests (page, content, base_version, summary, requested_by)
    values (p_page, p_content, p_base, left(coalesce(nullif(trim(p_summary), ''), 'Changes to ' || p_page), 200), op.id)
    returning id into rid;
  perform private.audit(op.id, 'review.submitted', p_page, jsonb_build_object('review', rid), p_auth);
  perform private.enqueue('review.submitted', jsonb_build_object('page', p_page, 'by', op.name, 'review', rid));
  return jsonb_build_object('id', rid);
end $$;

create or replace function public.op_decide_review(p_actor uuid, p_auth jsonb, p_review uuid, p_approve boolean, p_reason text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare op public.operators; r public.review_requests; v public.page_versions;
begin
  op := private.op_assert(p_actor, p_auth, 'sensitive', true);
  select * into r from public.review_requests where id = p_review for update;
  if r.id is null or r.status <> 'pending' then perform private.fail('not_found', 'That request isn''t waiting any more.'); end if;
  if r.requested_by = op.id then perform private.fail('self_approval', 'A different convener has to approve your own request.'); end if;
  if not p_approve then
    update public.review_requests set status = 'rejected', decided_by = op.id, decided_at = now(), reason = left(p_reason, 500) where id = r.id;
    perform private.audit(op.id, 'review.rejected', r.page, jsonb_build_object('review', r.id), p_auth);
    perform private.enqueue('review.rejected', jsonb_build_object('page', r.page, 'to', r.requested_by, 'reason', p_reason));
    return jsonb_build_object('status', 'rejected');
  end if;
  perform pg_advisory_xact_lock(hashtext('publish:' || r.page));
  perform private.conflict(r.page, r.base_version);
  v := private.publish_version(r.page, r.content, r.summary, r.requested_by, op.id, null);
  update public.review_requests set status = 'approved', approved_by = op.id, decided_by = op.id, decided_at = now(), version_id = v.id where id = r.id;
  perform private.audit(op.id, 'review.approved', r.page, jsonb_build_object('review', r.id, 'version', v.version), p_auth);
  return jsonb_build_object('status', 'approved', 'version', v.version);
end $$;

create or replace function public.op_rewind(p_actor uuid, p_auth jsonb, p_page text, p_version int)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare op public.operators; chk record; src public.page_versions; v public.page_versions;
begin
  op := private.op_assert(p_actor, p_auth, 'sensitive', true, p_page);
  perform pg_advisory_xact_lock(hashtext('publish:' || p_page));
  select * into chk from private.verify_page_chain(p_page);
  if not chk.ok then
    perform private.audit(op.id, 'chain.broken', p_page, jsonb_build_object('broken_at', chk.broken_at), p_auth);
    perform private.enqueue('chain.broken', jsonb_build_object('page', p_page, 'broken_at', chk.broken_at));
    perform private.fail('chain_broken', format('The history of this page fails its hash check at v%s. Rewind is blocked until the tech team investigates.', chk.broken_at));
  end if;
  select * into src from public.page_versions where page = p_page and version = p_version;
  if src.id is null then perform private.fail('not_found', 'That version doesn''t exist.'); end if;
  if private.live_version(p_page) = p_version then perform private.fail('bad_request', 'That version is already live.'); end if;
  v := private.publish_version(p_page, src.content, 'Rewound to v' || p_version, op.id, null, p_version);
  perform private.audit(op.id, 'page.rewound', p_page, jsonb_build_object('to', p_version, 'version', v.version), p_auth);
  return jsonb_build_object('version', v.version, 'id', v.id);
end $$;

-- Presence lock. Returns who holds the page after the call.
create or replace function public.op_claim_lock(p_actor uuid, p_auth jsonb, p_page text, p_takeover boolean default false)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare op public.operators; l public.edit_locks;
begin
  op := private.op_assert(p_actor, p_auth, 'write', false, p_page);
  select * into l from public.edit_locks where page = p_page for update;
  if l.page is not null and l.operator_id <> op.id and l.expires_at > now() and not p_takeover then
    return jsonb_build_object('mine', false, 'holder', private.op_name(l.operator_id), 'holderId', l.operator_id, 'expiresAt', l.expires_at);
  end if;
  insert into public.edit_locks (page, operator_id, expires_at) values (p_page, op.id, now() + interval '90 seconds')
  on conflict (page) do update set operator_id = op.id, expires_at = excluded.expires_at;
  if p_takeover and l.page is not null and l.operator_id <> op.id then
    perform private.audit(op.id, 'lock.taken_over', p_page, jsonb_build_object('from', l.operator_id), p_auth);
    perform private.enqueue('lock.taken_over', jsonb_build_object('page', p_page, 'to', l.operator_id, 'by', op.name));
  end if;
  return jsonb_build_object('mine', true, 'holder', op.name, 'holderId', op.id, 'previousHolderId', case when p_takeover then l.operator_id end);
end $$;

create or replace function public.op_release_lock(p_actor uuid, p_auth jsonb, p_page text)
returns void language plpgsql security definer set search_path = '' as $$
declare op public.operators;
begin
  op := private.op_assert(p_actor, p_auth, 'read', false, p_page);
  delete from public.edit_locks where page = p_page and operator_id = op.id;
end $$;

-- ---------------------------------------------------------------------------------------------------------
-- Operators and access
create or replace function public.op_invite(p_actor uuid, p_auth jsonb, p_email text, p_name text, p_role text, p_scopes text[])
returns jsonb language plpgsql security definer set search_path = '' as $$
declare op public.operators; em text := lower(trim(p_email)); rid uuid;
begin
  op := private.op_assert(p_actor, p_auth, 'sensitive', true);
  if em !~ '^[a-z0-9._%+-]+@rvce\.edu\.in$' then perform private.fail('bad_request', 'Only @rvce.edu.in accounts can be operators.'); end if;
  if exists (select 1 from public.operators where email = em and status <> 'disabled') then perform private.fail('bad_request', 'That person is already an operator.'); end if;
  if exists (select 1 from public.access_requests where email = em and status = 'pending') then perform private.fail('bad_request', 'There''s already a request for this email.'); end if;
  if p_role = 'editor' and coalesce(cardinality(p_scopes), 0) = 0 then perform private.fail('bad_request', 'Pick at least one page they can edit.'); end if;
  insert into public.access_requests (kind, email, name, role, scopes, requested_by)
    values ('invite', em, nullif(trim(p_name), ''), p_role, case when p_role = 'convener' then '{}' else p_scopes end, op.id)
    returning id into rid;
  perform private.audit(op.id, 'access.requested', em, jsonb_build_object('kind', 'invite', 'role', p_role, 'scopes', p_scopes), p_auth);
  perform private.enqueue('access.requested', jsonb_build_object('email', em, 'role', p_role, 'by', op.name));
  return jsonb_build_object('id', rid);
end $$;

create or replace function public.op_change_role(p_actor uuid, p_auth jsonb, p_operator uuid, p_role text, p_scopes text[] default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare op public.operators; t public.operators; rid uuid;
begin
  op := private.op_assert(p_actor, p_auth, 'sensitive', true);
  select * into t from public.operators where id = p_operator;
  if t.id is null or t.status = 'disabled' then perform private.fail('not_found', 'That operator doesn''t exist.'); end if;
  if t.id = op.id then perform private.fail('self_change', 'Another convener has to change your role.'); end if;
  if t.role = 'convener' and p_role <> 'convener'
     and (select count(*) from public.operators where role = 'convener' and status <> 'disabled') <= 2 then
    perform private.fail('two_conveners', 'At least two conveners are required.');
  end if;
  if exists (select 1 from public.access_requests where email = t.email and status = 'pending') then perform private.fail('bad_request', 'There''s already a request for this email.'); end if;
  insert into public.access_requests (kind, operator_id, email, role, scopes, requested_by)
    values (case when p_role = t.role then 'scope' else 'role' end, t.id, t.email, p_role,
            case when p_role = 'convener' then '{}' else coalesce(p_scopes, t.scopes) end, op.id)
    returning id into rid;
  perform private.audit(op.id, 'access.requested', t.email, jsonb_build_object('kind', 'role', 'role', p_role), p_auth);
  return jsonb_build_object('id', rid);
end $$;

-- An editor asking for one more page.
create or replace function public.op_request_scope(p_actor uuid, p_auth jsonb, p_page text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare op public.operators; rid uuid;
begin
  op := private.op_assert(p_actor, p_auth, 'write');
  if not exists (select 1 from public.pages where id = p_page) then perform private.fail('bad_request', 'Unknown page.'); end if;
  if op.role = 'convener' or p_page = any (op.scopes) then perform private.fail('bad_request', 'You can already edit this page.'); end if;
  select id into rid from public.access_requests where email = op.email and status = 'pending';
  if rid is not null then return jsonb_build_object('id', rid, 'existing', true); end if;
  insert into public.access_requests (kind, operator_id, email, role, scopes, requested_by)
    values ('scope', op.id, op.email, 'editor', array(select distinct unnest(op.scopes || p_page)), op.id)
    returning id into rid;
  perform private.audit(op.id, 'access.requested', op.email, jsonb_build_object('kind', 'scope', 'page', p_page), p_auth);
  perform private.enqueue('access.requested', jsonb_build_object('email', op.email, 'page', p_page, 'by', op.name));
  return jsonb_build_object('id', rid);
end $$;

-- p_decision: 'approve' | 'decline' | 'cancel'
create or replace function public.op_decide_access(p_actor uuid, p_auth jsonb, p_request uuid, p_decision text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare op public.operators; r public.access_requests; t public.operators;
begin
  op := private.op_assert(p_actor, p_auth, 'sensitive', true);
  select * into r from public.access_requests where id = p_request for update;
  if r.id is null or r.status <> 'pending' then perform private.fail('not_found', 'That request isn''t waiting any more.'); end if;
  if p_decision = 'cancel' then
    if r.requested_by <> op.id then perform private.fail('forbidden', 'Only the person who asked can cancel this request.'); end if;
    update public.access_requests set status = 'cancelled', decided_by = op.id, decided_at = now() where id = r.id;
  elsif p_decision = 'decline' then
    update public.access_requests set status = 'declined', decided_by = op.id, decided_at = now() where id = r.id;
  elsif p_decision = 'approve' then
    if r.requested_by = op.id then perform private.fail('self_approval', 'You asked for this, so a different convener has to approve it.'); end if;
    if r.email = op.email then perform private.fail('self_change', 'Another convener has to change your access.'); end if;
    select * into t from public.operators where email = r.email;
    if r.kind = 'invite' then
      if t.id is null then
        insert into public.operators (email, name, role, scopes, status, created_by)
          values (r.email, coalesce(r.name, split_part(r.email, '@', 1)), r.role, r.scopes, 'active', op.id);
      else
        update public.operators set role = r.role, scopes = r.scopes, status = 'active' where id = t.id;
      end if;
    else
      if t.id is null or t.status = 'disabled' then perform private.fail('not_found', 'That operator no longer exists.'); end if;
      update public.operators set role = r.role, scopes = r.scopes where id = t.id;  -- trigger keeps two conveners
    end if;
    update public.access_requests set status = 'approved', approved_by = op.id, decided_by = op.id, decided_at = now() where id = r.id;
  else
    perform private.fail('bad_request', 'Unknown decision.');
  end if;
  perform private.audit(op.id, 'access.' || p_decision, r.email, jsonb_build_object('kind', r.kind, 'role', r.role, 'scopes', r.scopes), p_auth);
  return jsonb_build_object('status', p_decision);
end $$;

create or replace function public.op_remove_operator(p_actor uuid, p_auth jsonb, p_operator uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare op public.operators; t public.operators;
begin
  op := private.op_assert(p_actor, p_auth, 'sensitive', true);
  select * into t from public.operators where id = p_operator;
  if t.id is null or t.status = 'disabled' then perform private.fail('not_found', 'That operator doesn''t exist.'); end if;
  if t.id = op.id then perform private.fail('self_change', 'Another convener has to remove you.'); end if;
  update public.operators set status = 'disabled' where id = t.id;  -- trigger keeps two conveners
  if t.user_id is not null then delete from auth.sessions where user_id = t.user_id; end if;
  delete from public.edit_locks where operator_id = t.id;
  perform private.audit(op.id, 'operator.removed', t.email, '{}', p_auth);
  return jsonb_build_object('status', 'removed');
end $$;

-- Revoke one session, or every session of one operator. Any convener may revoke any session.
create or replace function public.op_revoke_sessions(p_actor uuid, p_auth jsonb, p_session uuid default null, p_operator uuid default null, p_all_but_mine boolean default false)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare op public.operators; n int; mine uuid := nullif(p_auth ->> 'session_id', '')::uuid;
begin
  op := private.op_assert(p_actor, p_auth, 'sensitive', true, null, true);
  if p_session is not null then
    delete from auth.sessions where id = p_session and user_id in (select user_id from public.operators);
  elsif p_operator is not null then
    delete from auth.sessions where user_id = (select user_id from public.operators where id = p_operator) and id <> mine;
  elsif p_all_but_mine then
    delete from auth.sessions where user_id = p_actor and id <> mine;
  else
    perform private.fail('bad_request', 'Say which session to sign out.');
  end if;
  get diagnostics n = row_count;
  perform private.audit(op.id, 'session.revoked', coalesce(p_session::text, p_operator::text, 'own-others'), jsonb_build_object('count', n), p_auth);
  return jsonb_build_object('revoked', n);
end $$;

create or replace function public.op_set_freeze(p_actor uuid, p_auth jsonb, p_on boolean)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare op public.operators; n int := 0;
begin
  op := private.op_assert(p_actor, p_auth, 'sensitive', true, null, true);
  update public.settings set "freeze" = p_on, updated_at = now(), updated_by = op.id where id;
  if p_on then
    -- Everyone else is signed out at once; the caller stays to investigate and unfreeze.
    delete from auth.sessions where user_id in (select user_id from public.operators where user_id is not null)
      and id <> nullif(p_auth ->> 'session_id', '')::uuid;
    get diagnostics n = row_count;
    delete from public.edit_locks;
  end if;
  perform private.audit(op.id, case when p_on then 'editing.frozen' else 'editing.unfrozen' end, null, jsonb_build_object('signed_out', n), p_auth);
  perform private.enqueue(case when p_on then 'editing.frozen' else 'editing.unfrozen' end, jsonb_build_object('by', op.name));
  return jsonb_build_object('freeze', p_on, 'signedOut', n);
end $$;

create or replace function public.op_update_settings(p_actor uuid, p_auth jsonb, p_idle int default null, p_passkey boolean default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare op public.operators; s public.settings;
begin
  op := private.op_assert(p_actor, p_auth, 'sensitive', true);
  update public.settings set
    idle_timeout_minutes = coalesce(p_idle, idle_timeout_minutes),
    require_passkey_for_conveners = coalesce(p_passkey, require_passkey_for_conveners),
    updated_at = now(), updated_by = op.id
  where id returning * into s;
  perform private.audit(op.id, 'settings.updated', null, jsonb_build_object('idle', p_idle, 'passkey', p_passkey), p_auth);
  return to_jsonb(s);
end $$;

create or replace function public.op_verify_chains(p_actor uuid, p_auth jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare op public.operators; res jsonb := '[]'; p record; c record; a record; ok boolean := true; total int := 0;
begin
  op := private.op_assert(p_actor, p_auth, 'read', true);
  for p in select id from public.pages order by id loop
    select * into c from private.verify_page_chain(p.id);
    res := res || jsonb_build_object('page', p.id, 'ok', c.ok, 'checked', c.checked, 'brokenAt', c.broken_at);
    ok := ok and c.ok; total := total + c.checked;
  end loop;
  select * into a from private.verify_audit_chain();
  perform private.audit(op.id, case when ok and a.ok then 'chain.verified' else 'chain.broken' end, null,
                        jsonb_build_object('versions', total, 'log_entries', a.checked), p_auth);
  return jsonb_build_object('ok', ok and a.ok, 'versions', total, 'pages', res, 'log', to_jsonb(a));
end $$;

-- ---------------------------------------------------------------------------------------------------------
-- Rate limiting (forms, sign-in helpers). Returns true when the call is allowed.
create or replace function public.hit_rate_limit(p_key text, p_limit int, p_window_seconds int)
returns boolean language plpgsql security definer set search_path = '' as $$
declare h int;
begin
  insert into public.rate_limits (key, window_start, hits) values (p_key, now(), 1)
  on conflict (key) do update set
    hits = case when public.rate_limits.window_start < now() - make_interval(secs => p_window_seconds) then 1 else public.rate_limits.hits + 1 end,
    window_start = case when public.rate_limits.window_start < now() - make_interval(secs => p_window_seconds) then now() else public.rate_limits.window_start end
  returning hits into h;
  return h <= p_limit;
end $$;

-- Instagram token kept server-side (refreshed by a scheduled job).
create or replace function public.ig_token_get() returns text
language sql stable security definer set search_path = '' as $$ select value from public.app_secrets where key = 'instagram_token' $$;
create or replace function public.ig_token_set(p_token text) returns void
language sql security definer set search_path = '' as $$
  insert into public.app_secrets (key, value, updated_at) values ('instagram_token', p_token, now())
  on conflict (key) do update set value = excluded.value, updated_at = now()
$$;

-- ---------------------------------------------------------------------------------------------------------
-- Reads
-- The only thing anon can read: the published content of one page.
create or replace function public.get_live_page(p_page text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('version', v.version, 'content', v.content)
  from public.live_pages l join public.page_versions v on v.id = l.version_id where l.page = p_page
$$;

-- RLS helpers: identity comes from the verified JWT PostgREST passes in.
create or replace function private.jwt_operator(p_convener boolean default false)
returns uuid language sql stable security definer set search_path = '' as $$
  select o.id from public.operators o
  where o.user_id = auth.uid() and o.status = 'active'
    and (auth.jwt() ->> 'aal') = 'aal2'
    and exists (select 1 from auth.sessions s where s.id = nullif(auth.jwt() ->> 'session_id', '')::uuid and s.user_id = o.user_id
                and s.created_at > now() - interval '8 hours')
    and (not p_convener or o.role = 'convener')
$$;

create or replace function private.jwt_can_write_page(p_page text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.operators o, public.settings s
    where o.id = private.jwt_operator() and s.id and not s."freeze"
      and (o.role = 'convener' or p_page = any (o.scopes))
  )
$$;

-- Works at aal1 so the sign-in screen can tell "set up 2-step" from "not on the list".
create or replace function public.my_operator()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', o.id, 'name', o.name, 'email', o.email, 'role', o.role, 'scopes', o.scopes, 'status', o.status,
                            'lockedUntil', o.locked_until,
                            'settings', (select jsonb_build_object('freeze', "freeze", 'idleTimeoutMinutes', idle_timeout_minutes,
                                                                   'requirePasskeyForConveners', require_passkey_for_conveners)
                                         from public.settings where id))
  from public.operators o where o.user_id = auth.uid() and o.status = 'active'
$$;

-- Everything the Security page shows. Conveners only.
create or replace function public.admin_overview()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare me uuid := private.jwt_operator(true);
begin
  if me is null then perform private.fail('forbidden', 'Only conveners can see this.'); end if;
  return jsonb_build_object(
    'me', me,
    'operators', coalesce((select jsonb_agg(jsonb_build_object(
        'id', o.id, 'name', o.name, 'email', o.email, 'role', o.role, 'scopes', o.scopes, 'status', o.status,
        'lastSignIn', o.last_sign_in_at,
        'mfa', exists (select 1 from auth.mfa_factors f where f.user_id = o.user_id and f.status = 'verified'))
        order by o.role, o.created_at) from public.operators o where o.status <> 'disabled'), '[]'),
    'requests', coalesce((select jsonb_agg(jsonb_build_object(
        'id', r.id, 'kind', r.kind, 'email', r.email, 'role', r.role, 'scopes', r.scopes, 'by', private.op_name(r.requested_by),
        'mine', r.requested_by = me, 'at', r.created_at) order by r.created_at)
        from public.access_requests r where r.status = 'pending'), '[]'),
    'reviews', coalesce((select jsonb_agg(jsonb_build_object(
        'id', r.id, 'page', r.page, 'summary', r.summary, 'by', private.op_name(r.requested_by), 'mine', r.requested_by = me, 'at', r.created_at)
        order by r.created_at) from public.review_requests r where r.status = 'pending'), '[]'),
    'sessions', coalesce((select jsonb_agg(jsonb_build_object(
        'id', s.id, 'operator', o.name, 'operatorId', o.id, 'userAgent', s.user_agent, 'ip', host(s.ip),
        'createdAt', s.created_at, 'lastActive', coalesce(s.refreshed_at, s.updated_at, s.created_at),
        'here', s.id = nullif(auth.jwt() ->> 'session_id', '')::uuid)
        order by coalesce(s.refreshed_at, s.updated_at, s.created_at) desc)
        from auth.sessions s join public.operators o on o.user_id = s.user_id), '[]'),
    'settings', (select to_jsonb(s) from public.settings s where id),
    'log', coalesce((select jsonb_agg(to_jsonb(l) - 'prev_hash' order by l.id desc) from (
        select * from public.audit_log order by id desc limit 100) l), '[]')
  );
end $$;

-- ---------------------------------------------------------------------------------------------------------
-- Auth hooks (enable in the dashboard: Authentication → Hooks)

-- Custom access token hook: runs whenever Supabase is about to issue a token (sign-in, 2-step, refresh).
-- Re-checks on the server what Google's hd hint only suggests. Returning an error means no token is issued.
create or replace function public.hook_access_token(event jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := (event ->> 'user_id')::uuid;
  method text := coalesce(event ->> 'authentication_method', '');
  u record; op public.operators; frozen boolean; reason text; msg text;
begin
  select email, email_confirmed_at, raw_user_meta_data into u from auth.users where id = uid;
  select "freeze" into frozen from public.settings where id;
  select * into op from public.operators where email = lower(u.email);

  if u.email_confirmed_at is null or coalesce((u.raw_user_meta_data ->> 'email_verified')::boolean, true) is false then
    reason := 'email_unverified'; msg := 'Your Google email isn''t verified.';
  elsif lower(u.email) !~ '@rvce\.edu\.in$' then
    reason := 'wrong_domain'; msg := 'Only @rvce.edu.in accounts can sign in.';
  elsif op.id is null or op.status <> 'active' then
    reason := 'not_on_list'; msg := 'This account isn''t on the operator list.';
  elsif frozen and op.role <> 'convener' then
    reason := 'frozen'; msg := 'Editing is frozen. A convener has to unfreeze it before editors can sign in.';
  end if;

  if reason is not null then
    -- No token is issued, so no usable session exists. Clearing auth.sessions here could deadlock with
    -- Supabase Auth's own transaction; the client signs out and every function re-checks the allowlist.
    if method <> 'token_refresh' then
      perform private.audit(op.id, 'signin.blocked', lower(u.email), jsonb_build_object('reason', reason), '{}'::jsonb, lower(u.email));
      perform private.enqueue('signin.blocked', jsonb_build_object('email', lower(u.email), 'reason', reason));
    end if;
    return jsonb_build_object('error', jsonb_build_object('http_code', 403, 'message', reason || ':' || lower(coalesce(u.email, '')) || ':' || msg));
  end if;

  if op.user_id is distinct from uid then update public.operators set user_id = uid where id = op.id; end if;
  if method in ('oauth', 'totp') then
    if method = 'oauth' then update public.operators set last_sign_in_at = now() where id = op.id; end if;
    perform private.audit(op.id, case when method = 'oauth' then 'signin' else 'mfa.verified' end, op.email, '{}', '{}'::jsonb);
    if method = 'oauth' then perform private.enqueue('signin', jsonb_build_object('email', op.email, 'name', op.name)); end if;
  end if;
  return jsonb_build_object('claims', event -> 'claims');
end $$;

-- MFA verification attempt hook: 5 wrong codes in 15 minutes locks sensitive actions for 15 minutes.
create or replace function public.hook_mfa_verification_attempt(event jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := (event ->> 'user_id')::uuid; op public.operators; fails int;
begin
  select * into op from public.operators where user_id = uid;
  if op.locked_until > now() then
    return jsonb_build_object('decision', 'reject', 'message', 'locked:Too many wrong codes. Sensitive actions are locked for 15 minutes and the conveners have been alerted.');
  end if;
  if (event ->> 'valid')::boolean then
    delete from public.mfa_failures where user_id = uid;
    return jsonb_build_object('decision', 'continue');
  end if;
  insert into public.mfa_failures (user_id) values (uid);
  select count(*) into fails from public.mfa_failures where user_id = uid and at > now() - interval '15 minutes';
  if fails >= 5 then
    update public.operators set locked_until = now() + interval '15 minutes' where id = op.id;
    delete from public.mfa_failures where user_id = uid;
    perform private.audit(op.id, 'mfa.locked', op.email, jsonb_build_object('failures', fails), '{}'::jsonb);
    perform private.enqueue('mfa.locked', jsonb_build_object('email', op.email, 'name', op.name));
    return jsonb_build_object('decision', 'reject', 'message', 'locked:Too many wrong codes. Sensitive actions are locked for 15 minutes and the conveners have been alerted.');
  end if;
  return jsonb_build_object('decision', 'reject', 'message', format('wrong_code:That code didn’t match. %s tries left.', 5 - fails));
end $$;
