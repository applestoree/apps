-- REVIEWABLE SQL SOURCE ONLY — NOT A MIGRATION.
-- Must be emitted as a migration using the Supabase CLI after it is available.
-- No SQL in this file has been applied to any Supabase project.

create table if not exists public.as_admin_sessions (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  last_seen_at timestamptz,
  revoked_at timestamptz,
  constraint as_admin_sessions_expiry_check check (expires_at > created_at)
);

create table if not exists public.as_admin_login_attempts (
  source_hash text primary key check (source_hash ~ '^[0-9a-f]{64}$'),
  failed_attempts integer not null default 0 check (failed_attempts >= 0),
  window_started_at timestamptz not null default now(),
  locked_until timestamptz,
  updated_at timestamptz not null default now()
);

alter table public.as_admin_sessions enable row level security;
alter table public.as_admin_login_attempts enable row level security;
revoke all on public.as_admin_sessions from public, anon, authenticated;
revoke all on public.as_admin_login_attempts from public, anon, authenticated;
grant select, insert, update, delete on public.as_admin_sessions to service_role;
grant select, insert, update, delete on public.as_admin_login_attempts to service_role;

-- Invoker functions are callable only by service_role. Their upserts are atomic,
-- so concurrent requests cannot bypass the counter with read-then-write races.
create or replace function public.as_admin_check_login_rate_limit(p_source_hash text)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare v_row public.as_admin_login_attempts%rowtype;
begin
  if p_source_hash !~ '^[0-9a-f]{64}$' then return jsonb_build_object('allowed', false); end if;
  insert into public.as_admin_login_attempts(source_hash)
  values (p_source_hash)
  on conflict (source_hash) do update
    set updated_at = now()
  returning * into v_row;
  return jsonb_build_object(
    'allowed', (v_row.locked_until is null or v_row.locked_until <= now()),
    'retry_after_seconds', case when v_row.locked_until > now()
      then ceil(extract(epoch from (v_row.locked_until - now())))::integer else 0 end
  );
end;
$$;

create or replace function public.as_admin_record_login_failure(p_source_hash text)
returns void language plpgsql security invoker set search_path = '' as $$
begin
  if p_source_hash !~ '^[0-9a-f]{64}$' then return; end if;
  insert into public.as_admin_login_attempts(source_hash, failed_attempts, window_started_at, locked_until)
  values (p_source_hash, 1, now(), null)
  on conflict (source_hash) do update set
    failed_attempts = case
      when public.as_admin_login_attempts.window_started_at < now() - interval '15 minutes' then 1
      else public.as_admin_login_attempts.failed_attempts + 1 end,
    window_started_at = case
      when public.as_admin_login_attempts.window_started_at < now() - interval '15 minutes' then now()
      else public.as_admin_login_attempts.window_started_at end,
    locked_until = case
      when (case when public.as_admin_login_attempts.window_started_at < now() - interval '15 minutes'
        then 1 else public.as_admin_login_attempts.failed_attempts + 1 end) >= 5
      then now() + interval '15 minutes' else public.as_admin_login_attempts.locked_until end,
    updated_at = now();
end;
$$;

create or replace function public.as_admin_clear_login_failures(p_source_hash text)
returns void language sql security invoker set search_path = '' as $$
  delete from public.as_admin_login_attempts where source_hash = p_source_hash;
$$;

revoke all on function public.as_admin_check_login_rate_limit(text) from public, anon, authenticated;
revoke all on function public.as_admin_record_login_failure(text) from public, anon, authenticated;
revoke all on function public.as_admin_clear_login_failures(text) from public, anon, authenticated;
grant execute on function public.as_admin_check_login_rate_limit(text) to service_role;
grant execute on function public.as_admin_record_login_failure(text) to service_role;
grant execute on function public.as_admin_clear_login_failures(text) to service_role;
