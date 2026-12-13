-- Security rules. Every block must refuse what it says. Runs in one transaction that is rolled back.
begin;

-- Fixtures: two real conveners and the Events head, signed in with 2-step sessions.
update public.operators set email = 'co@rvce.edu.in', status = 'active' where email = 'co-convener.placeholder@rvce.edu.in';
update public.operators set email = 'events@rvce.edu.in', status = 'active' where email = 'events.placeholder@rvce.edu.in';
select tests.sign_in('ecell@rvce.edu.in') as conv_a \gset
select tests.sign_in('co@rvce.edu.in') as conv_b \gset
select tests.sign_in('events@rvce.edu.in') as editor \gset
select id as editor_op from public.operators where email = 'events@rvce.edu.in' \gset
select id as conv_b_op from public.operators where email = 'co@rvce.edu.in' \gset
select id as conv_a_op from public.operators where email = 'ecell@rvce.edu.in' \gset

\set content '''{"title":"FAQ v1"}''::jsonb'

-- 1. anon can't write (or read) anything except published content -----------------------------------------
set local role anon;
select tests.expect_fail('anon inserts a version', $$insert into public.page_versions (page, content, summary, published_by, prev_hash, hash) values ('faq', '{}', 'x', gen_random_uuid(), '', '')$$, 'permission denied');
select tests.expect_fail('anon writes a draft', $$insert into public.page_drafts (page, operator_id, content) values ('faq', gen_random_uuid(), '{}')$$, 'permission denied');
select tests.expect_fail('anon adds an operator', $$insert into public.operators (email, name, role) values ('x@rvce.edu.in', 'x', 'convener')$$, 'permission denied');
select tests.expect_fail('anon writes the log', $$insert into public.audit_log (action, prev_hash, hash) values ('x', '', '')$$, 'permission denied');
select tests.expect_fail('anon unfreezes', $$update public.settings set "freeze" = false$$, 'permission denied');
select tests.expect_fail('anon posts a form directly', $$insert into public.form_submissions (form, data) values ('x', '{}')$$, 'permission denied');
select tests.expect_fail('anon reads the operator list', $$select * from public.operators$$, 'permission denied');
select tests.expect_fail('anon calls publish', format($$select public.op_publish(%L, '{}', 'faq', '{}', 0, 'x')$$, :'conv_a'), 'permission denied');
select tests.ok('anon reads published content (none yet)', public.get_live_page('faq') is null);
reset role;

-- authenticated users can't call the privileged functions directly either
select tests.as_jwt(:'conv_a');
select tests.expect_fail('browser calls op_publish directly', format($$select public.op_publish(%L, '{}', 'faq', '{}', 0, 'x')$$, :'conv_a'), 'permission denied');
select tests.expect_fail('browser inserts a version directly', $$insert into public.page_versions (page, content, summary, published_by, prev_hash, hash) values ('faq', '{}', 'x', gen_random_uuid(), '', '')$$, 'permission denied');
reset role;

-- 2. editors stay inside their scope (RLS and the functions) ----------------------------------------------------
select tests.as_jwt(:'editor');
insert into public.page_drafts (page, operator_id, content) values ('events', :'editor_op', '{"ok":true}');
select tests.ok('editor saves a draft for Events (in scope)', (select count(*) from public.page_drafts where page = 'events') = 1);
select tests.expect_fail('editor writes a Home draft (RLS)', format($$insert into public.page_drafts (page, operator_id, content) values ('home', %L, '{}')$$, :'editor_op'), 'row-level security');
select tests.expect_fail('editor writes a draft as someone else (RLS)', format($$insert into public.page_drafts (page, operator_id, content) values ('events', %L, '{}')$$, :'conv_a_op'), 'row-level security');
select tests.ok('editor sees no security log rows', (select count(*) from public.audit_log) = 0);
reset role;
select tests.as_jwt(:'editor', 'aal1');
select tests.expect_fail('editor without 2-step writes a draft (RLS)', format($$insert into public.page_drafts (page, operator_id, content) values ('events', %L, '{}')$$, :'editor_op'), 'row-level security');
reset role;
select tests.expect_fail('editor submits Home for review', format($$select public.op_submit_review(%L, tests.auth(%L), 'home', '{}', 0, 'x')$$, :'editor', :'editor'), 'out_of_scope');
select tests.expect_fail('editor claims the Home lock', format($$select public.op_claim_lock(%L, tests.auth(%L), 'home')$$, :'editor', :'editor'), 'out_of_scope');
select tests.expect_fail('editor publishes Events', format($$select public.op_publish(%L, tests.auth(%L), 'events', '{}', 0, 'x')$$, :'editor', :'editor'), 'forbidden');
select tests.expect_fail('editor rewinds', format($$select public.op_rewind(%L, tests.auth(%L), 'events', 1)$$, :'editor', :'editor'), 'forbidden');
select tests.expect_fail('editor invites someone', format($$select public.op_invite(%L, tests.auth(%L), 'new@rvce.edu.in', 'New', 'editor', '{faq}')$$, :'editor', :'editor'), 'forbidden');

-- MFA and step-up
select tests.expect_fail('publish without 2-step session', format($$select public.op_publish(%L, tests.auth(%L, 'aal1'), 'faq', '{}', 0, 'x')$$, :'conv_a', :'conv_a'), 'mfa_required');
select tests.expect_fail('publish with a stale 2-step check', format($$select public.op_publish(%L, tests.auth(%L, 'aal2', 400), 'faq', '{}', 0, 'x')$$, :'conv_a', :'conv_a'), 'step_up_required');
select tests.expect_fail('publish with no 2-step check', format($$select public.op_publish(%L, tests.auth(%L, 'aal2', null), 'faq', '{}', 0, 'x')$$, :'conv_a', :'conv_a'), 'step_up_required');
select tests.expect_fail('stranger publishes', format($$select public.op_publish(%L, tests.auth(%L), 'faq', '{}', 0, 'x')$$, gen_random_uuid(), gen_random_uuid()), 'not_operator');

-- 3. history is append-only for everyone ------------------------------------------------------------------------
select public.op_publish(:'conv_a', tests.auth(:'conv_a'), 'faq', :content, 0, 'First FAQ');
select public.op_publish(:'conv_a', tests.auth(:'conv_a'), 'faq', '{"title":"FAQ v2"}', 1, 'Second FAQ');
select tests.ok('two versions, live is v2', (public.get_live_page('faq') ->> 'version')::int = 2);
select tests.expect_fail('stale base version is a conflict', format($$select public.op_publish(%L, tests.auth(%L), 'faq', '{}', 1, 'x')$$, :'conv_a', :'conv_a'), 'conflict');
set local role service_role;
select tests.expect_fail('service role edits a version', $$update public.page_versions set summary = 'x'$$, 'permission denied');
select tests.expect_fail('service role deletes a version', $$delete from public.page_versions$$, 'permission denied');
select tests.expect_fail('service role edits the log', $$update public.audit_log set action = 'x'$$, 'permission denied');
select tests.expect_fail('service role deletes the log', $$delete from public.audit_log$$, 'permission denied');
reset role;
select tests.expect_fail('owner edits a version (trigger)', $$update public.page_versions set summary = 'x'$$, 'append_only');
select tests.expect_fail('owner deletes a version (trigger)', $$delete from public.page_versions$$, 'append_only');
select tests.expect_fail('owner truncates versions (trigger)', $$truncate public.page_versions cascade$$, 'append_only');
select tests.expect_fail('owner edits the log (trigger)', $$update public.audit_log set action = 'x'$$, 'append_only');
select tests.expect_fail('owner deletes the log (trigger)', $$delete from public.audit_log$$, 'append_only');
select tests.expect_fail('owner truncates the log (trigger)', $$truncate public.audit_log$$, 'append_only');
select tests.ok('version hashes chain', (select ok from private.verify_page_chain('faq')));
select tests.ok('log hashes chain', (select ok from private.verify_audit_chain()));

-- Rewind restores v1 as a NEW version; nothing is deleted.
select public.op_rewind(:'conv_a', tests.auth(:'conv_a'), 'faq', 1);
select tests.ok('rewind makes v3 with v1''s content', (select content = :content and restored_from = 1 from public.page_versions where page = 'faq' and version = 3));
select tests.ok('live page is v3', (public.get_live_page('faq') ->> 'version')::int = 3);
select tests.ok('history kept', (select count(*) from public.page_versions where page = 'faq') = 3);

-- 4. at least two conveners; nobody changes or removes themselves ------------------------------------------------
select tests.expect_fail('remove the second convener', format($$select public.op_remove_operator(%L, tests.auth(%L), %L)$$, :'conv_a', :'conv_a', :'conv_b_op'), 'two_conveners');
select tests.expect_fail('ask to demote the second convener', format($$select public.op_change_role(%L, tests.auth(%L), %L, 'editor')$$, :'conv_a', :'conv_a', :'conv_b_op'), 'two_conveners');
select tests.expect_fail('remove yourself', format($$select public.op_remove_operator(%L, tests.auth(%L), %L)$$, :'conv_a', :'conv_a', :'conv_a_op'), 'self_change');
select tests.expect_fail('change your own role', format($$select public.op_change_role(%L, tests.auth(%L), %L, 'editor')$$, :'conv_a', :'conv_a', :'conv_a_op'), 'self_change');
select tests.expect_fail('demote a convener directly in the table', format($$update public.operators set role = 'editor' where id = %L$$, :'conv_b_op'), 'two_conveners');
select tests.expect_fail('delete a convener directly in the table', format($$delete from public.operators where id = %L$$, :'conv_b_op'), 'two_conveners');

-- 5. no self-approval --------------------------------------------------------------------------------------------
select public.op_invite(:'conv_a', tests.auth(:'conv_a'), 'third@rvce.edu.in', 'Third', 'convener', '{}') ->> 'id' as req \gset
select tests.expect_fail('approve your own invite', format($$select public.op_decide_access(%L, tests.auth(%L), %L, 'approve')$$, :'conv_a', :'conv_a', :'req'), 'self_approval');
select tests.expect_fail('constraint stops approver = requester', format($$update public.access_requests set approved_by = requested_by where id = %L$$, :'req'), 'approver_is_not_requester');
select tests.expect_fail('invite a non-RVCE email', format($$select public.op_invite(%L, tests.auth(%L), 'someone@gmail.com', 'X', 'editor', '{faq}')$$, :'conv_a', :'conv_a'), 'rvce.edu.in');
select public.op_decide_access(:'conv_b', tests.auth(:'conv_b'), :'req', 'approve');
select tests.ok('a different convener approved: three conveners', (select count(*) from public.operators where role = 'convener' and status = 'active') = 3);
-- now one convener can be demoted, but only with someone else's approval
select public.op_change_role(:'conv_a', tests.auth(:'conv_a'), :'conv_b_op', 'editor', '{faq}') ->> 'id' as req2 \gset
select tests.expect_fail('target approves their own demotion', format($$select public.op_decide_access(%L, tests.auth(%L), %L, 'approve')$$, :'conv_b', :'conv_b', :'req2'), 'self_change');

select public.op_submit_review(:'conv_b', tests.auth(:'conv_b'), 'faq', '{"title":"from B"}', 3, 'B edit') ->> 'id' as rev \gset
select tests.expect_fail('approve your own content', format($$select public.op_decide_review(%L, tests.auth(%L), %L, true)$$, :'conv_b', :'conv_b', :'rev'), 'self_approval');
select public.op_submit_review(:'editor', tests.auth(:'editor'), 'events', '{"title":"Events v1"}', 0, 'New events') ->> 'id' as rev2 \gset
select public.op_decide_review(:'conv_a', tests.auth(:'conv_a'), :'rev2', true);
select tests.ok('approved submission is live, credited to the editor', (select published_by = :'editor_op'::uuid and approved_by = :'conv_a_op'::uuid from public.page_versions where page = 'events' and version = 1));

-- 6. freeze stops every write --------------------------------------------------------------------------------------
select public.op_set_freeze(:'conv_a', tests.auth(:'conv_a'), true);
select tests.ok('freeze signs everyone else out', (select count(*) from auth.sessions) = 1);
insert into auth.sessions (id, user_id) values (:'editor', :'editor'), (:'conv_b', :'conv_b');  -- pretend they came back
select tests.as_jwt(:'editor');
select tests.expect_fail('editor saves a draft while frozen (RLS)', format($$insert into public.page_drafts (page, operator_id, content) values ('events', %L, '{}') on conflict (page, operator_id) do update set content = excluded.content$$, :'editor_op'), 'row-level security');
reset role;
select tests.ok('the frozen update changed nothing', (select content = '{"ok":true}' from public.page_drafts where page = 'events'));
select tests.expect_fail('publish while frozen', format($$select public.op_publish(%L, tests.auth(%L), 'faq', '{}', 3, 'x')$$, :'conv_a', :'conv_a'), 'frozen');
select tests.expect_fail('rewind while frozen', format($$select public.op_rewind(%L, tests.auth(%L), 'faq', 1)$$, :'conv_a', :'conv_a'), 'frozen');
select tests.expect_fail('submit for review while frozen', format($$select public.op_submit_review(%L, tests.auth(%L), 'events', '{}', 1, 'x')$$, :'editor', :'editor'), 'frozen');
select tests.expect_fail('invite while frozen', format($$select public.op_invite(%L, tests.auth(%L), 'n@rvce.edu.in', 'N', 'editor', '{faq}')$$, :'conv_a', :'conv_a'), 'frozen');
select tests.ok('editor gets no token while frozen (hook)', public.hook_access_token(jsonb_build_object('user_id', :'editor', 'authentication_method', 'oauth', 'claims', '{}'::jsonb)) -> 'error' ->> 'message' like 'frozen:%');
select tests.ok('convener can still sign in while frozen', not (public.hook_access_token(jsonb_build_object('user_id', :'conv_a', 'authentication_method', 'oauth', 'claims', '{}'::jsonb)) ? 'error'));
select public.op_set_freeze(:'conv_a', tests.auth(:'conv_a'), false);

-- 7. a broken hash chain blocks rewind ---------------------------------------------------------------------------
set local session_replication_role = replica;  -- superuser-only: disables triggers to simulate tampering
update public.page_versions set content = '{"title":"tampered"}' where page = 'faq' and version = 2;
set local session_replication_role = origin;
select tests.ok('verify finds the tampered version', (select broken_at = 2 from private.verify_page_chain('faq')));
select tests.expect_fail('rewind refuses a broken chain', format($$select public.op_rewind(%L, tests.auth(%L), 'faq', 1)$$, :'conv_a', :'conv_a'), 'chain_broken');

-- 8. sign-in checks and lockout --------------------------------------------------------------------------------
insert into auth.users (id, email, email_confirmed_at) values ('00000000-0000-0000-0000-0000000000a1', 'someone@gmail.com', now()),
  ('00000000-0000-0000-0000-0000000000a2', 'stranger@rvce.edu.in', now()), ('00000000-0000-0000-0000-0000000000a3', 'ecell2@rvce.edu.in', null);
select tests.ok('gmail account gets no token', public.hook_access_token('{"user_id":"00000000-0000-0000-0000-0000000000a1","authentication_method":"oauth","claims":{}}') -> 'error' ->> 'message' like 'wrong_domain:%');
select tests.ok('RVCE account not on the list gets no token', public.hook_access_token('{"user_id":"00000000-0000-0000-0000-0000000000a2","authentication_method":"oauth","claims":{}}') -> 'error' ->> 'message' like 'not_on_list:%');
select tests.ok('unverified email gets no token', public.hook_access_token('{"user_id":"00000000-0000-0000-0000-0000000000a3","authentication_method":"oauth","claims":{}}') -> 'error' ->> 'message' like 'email_unverified:%');
select tests.ok('blocked sign-ins are logged', (select count(*) from public.audit_log where action = 'signin.blocked') >= 3);
select tests.ok('allowed sign-in is logged and queued for email', not (public.hook_access_token(jsonb_build_object('user_id', :'conv_b', 'authentication_method', 'oauth', 'claims', '{}'::jsonb)) ? 'error')
  and exists (select 1 from public.notifications where kind = 'signin'));
select public.hook_mfa_verification_attempt(jsonb_build_object('user_id', :'conv_b', 'valid', false)) from generate_series(1, 4);
select tests.ok('fifth wrong code locks', public.hook_mfa_verification_attempt(jsonb_build_object('user_id', :'conv_b', 'valid', false)) ->> 'message' like 'locked:%');
select tests.ok('a right code is still rejected while locked', public.hook_mfa_verification_attempt(jsonb_build_object('user_id', :'conv_b', 'valid', true)) ->> 'decision' = 'reject');
select tests.expect_fail('locked convener can''t do sensitive actions', format($$select public.op_set_freeze(%L, tests.auth(%L), true)$$, :'conv_b', :'conv_b'), 'locked');

-- 9. revoked sessions stop working immediately ------------------------------------------------------------------
select public.op_revoke_sessions(:'conv_a', tests.auth(:'conv_a'), null, :'editor_op');
select tests.expect_fail('revoked editor submits', format($$select public.op_submit_review(%L, tests.auth(%L), 'events', '{}', 1, 'x')$$, :'editor', :'editor'), 'session_revoked');
select public.op_remove_operator(:'conv_a', tests.auth(:'conv_a'), :'editor_op');
select tests.ok('removed operator gets no token', public.hook_access_token(jsonb_build_object('user_id', :'editor', 'authentication_method', 'token_refresh', 'claims', '{}'::jsonb)) ? 'error');

-- 10. moving a '|' between log fields is caught (the old '|'-joined hash missed this) -------------------------
select private.audit(null, 'note', 'faq|home', '{}', '{}'::jsonb);
set local session_replication_role = replica;
update public.audit_log set action = 'note|faq', target = 'home' where id = (select max(id) from public.audit_log);
set local session_replication_role = origin;
select tests.ok('verify finds a shifted field boundary', not (select ok from private.verify_audit_chain()));


-- 11. pictures: anon reads them only through the live page, merged by hash; operators can't write the cache ----
reset role;
insert into public.media_cache (source_hash, source, resolved, status) values
  (repeat('a', 64), '{"kind":"instagram"}', '{"status":"gone","sourceHash":"aaaa"}', 'gone'),
  (repeat('b', 64), '{"kind":"instagram"}', '{"status":"ok"}', 'ok');
select public.op_publish(:'conv_a', tests.auth(:'conv_a'), 'gallery',
  jsonb_build_object('albums', jsonb_build_array(jsonb_build_object('media', jsonb_build_object('resolved', jsonb_build_object('sourceHash', repeat('a', 64)))))),
  0, 'pictures');
set local role anon;
select tests.ok('live page carries the newest status of its pictures', public.get_live_page('gallery') -> 'media' -> repeat('a', 64) ->> 'status' = 'gone');
select tests.ok('live page carries only the pictures it references', not (public.get_live_page('gallery') -> 'media' ? repeat('b', 64)));
select tests.expect_fail('anon reads the media cache', $$select * from public.media_cache$$, 'permission denied');
select tests.ok('anon sees no media overview', public.media_overview() is null);
select tests.expect_fail('anon marks the Instagram connection', $$select public.ig_status_set('ok')$$, 'permission denied');
reset role;
select tests.as_jwt(:'conv_a');
set local role authenticated;
select tests.expect_fail('an operator writes the media cache directly', $$insert into public.media_cache (source_hash, source, resolved, status) values (repeat('c', 64), '{}', '{}', 'ok')$$, 'permission denied');
select tests.ok('a convener sees the media overview', public.media_overview() -> 'counts' ->> 'gone' = '1');
reset role;

rollback;
