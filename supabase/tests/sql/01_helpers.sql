-- TEST ONLY helpers, applied after the migrations and seed.
create schema if not exists tests;
grant usage on schema tests to public;

-- Runs p_sql and passes only if it fails with an error whose code or text matches p_expect.
create or replace function tests.expect_fail(p_label text, p_sql text, p_expect text) returns void
language plpgsql as $$
declare msg text; det text;
begin
  begin
    execute p_sql;
  exception when others then
    get stacked diagnostics msg = message_text, det = pg_exception_detail;
    msg := msg || coalesce(' — ' || nullif(det, ''), '');
    if msg ~* p_expect or sqlstate ~* p_expect then
      raise notice 'ok   refused: % (%)', p_label, msg;
      return;
    end if;
    raise exception 'FAIL %: expected "%", got "%" [%]', p_label, p_expect, msg, sqlstate;
  end;
  raise exception 'FAIL %: expected refusal "%", but it succeeded', p_label, p_expect;
end $$;

create or replace function tests.ok(p_label text, p_cond boolean) returns void language plpgsql as $$
begin
  if p_cond is not true then raise exception 'FAIL %', p_label; end if;
  raise notice 'ok   %', p_label;
end $$;
grant execute on all functions in schema tests to public;

-- A signed-in operator: auth user + session, linked to the operators row by email.
create or replace function tests.sign_in(p_email text) returns uuid language plpgsql as $$
declare uid uuid := gen_random_uuid();
begin
  insert into auth.users (id, email, email_confirmed_at) values (uid, p_email, now());
  insert into auth.sessions (id, user_id, user_agent, ip) values (uid, uid, 'test', '127.0.0.1');  -- session id = user id for brevity
  update public.operators set user_id = uid where email = p_email;
  return uid;
end $$;

-- The JWT facts an Edge Function passes in. p_step_age: seconds since the last 2-step check (null = never).
create or replace function tests.auth(p_uid uuid, p_aal text default 'aal2', p_step_age int default 10) returns jsonb
language sql as $$
  select jsonb_build_object('aal', p_aal, 'session_id', p_uid, 'ip', '127.0.0.1', 'ua', 'test',
    'amr', case when p_step_age is null then jsonb_build_array(jsonb_build_object('method', 'oauth', 'timestamp', extract(epoch from now())::bigint - 600))
           else jsonb_build_array(jsonb_build_object('method', 'totp', 'timestamp', extract(epoch from now())::bigint - p_step_age)) end)
$$;

-- Act as the browser would through PostgREST with this user's JWT.
create or replace function tests.as_jwt(p_uid uuid, p_aal text default 'aal2') returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_uid, 'role', 'authenticated', 'aal', p_aal, 'session_id', p_uid)::text, true);
  execute 'set local role authenticated';
end $$;
