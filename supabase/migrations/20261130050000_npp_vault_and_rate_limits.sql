-- North Pole Post only. Every object is prefixed npp_.
-- This Supabase project is shared with Embive. Do not alter other apps' objects,
-- default privileges, or extensions beyond ensuring Vault is available.

create schema if not exists vault;

do $$
begin
  if not exists (select 1 from pg_extension where extname = 'supabase_vault') then
    create extension supabase_vault with schema vault;
  end if;
end
$$;

-- Short-lived counters only. ip_key is a hash, never a raw address.
-- The natural key matches how every lookup is made. Old windows are deleted,
-- so the table stays small even though hashed keys scatter inserts.
create table public.npp_rate_limits (
  ip_key text not null check (char_length(ip_key) between 1 and 80),
  bucket text not null check (bucket in (
    'letter_hour', 'letter_day',
    'doodle_hour', 'doodle_day',
    'pps_hour', 'pps_day',
    'global_day'
  )),
  window_start timestamptz not null,
  hits integer not null default 0 check (hits >= 0),
  primary key (ip_key, bucket, window_start)
);

comment on table public.npp_rate_limits is
  'North Pole Post request counters. ip_key is a salted hash. No letter text is stored.';

create index npp_rate_limits_window_idx on public.npp_rate_limits (window_start);

alter table public.npp_rate_limits enable row level security;

-- No policies: anon and authenticated cannot see rows. RLS is not FORCEd so the
-- function owner (the migration role) can write from the security-definer RPCs.
-- The Data API is not granted to browser roles below.

revoke all on table public.npp_rate_limits from public;
revoke all on table public.npp_rate_limits from anon;
revoke all on table public.npp_rate_limits from authenticated;
grant select, insert, update, delete on table public.npp_rate_limits to service_role;

-- Returns the Anthropic key stored with:
--   select vault.create_secret('<key>', 'npp_anthropic_api_key');
-- Callable only by service_role. The edge function caches the result.
create or replace function public.npp_get_anthropic_key()
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_key text;
begin
  if coalesce(auth.jwt() ->> 'role', '') is distinct from 'service_role' then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  select s.decrypted_secret
    into v_key
  from vault.decrypted_secrets as s
  where s.name = 'npp_anthropic_api_key'
  order by s.created_at desc
  limit 1;

  return v_key;
end;
$$;

comment on function public.npp_get_anthropic_key() is
  'Decrypts the North Pole Post Anthropic API key from Vault. service_role only.';

revoke all on function public.npp_get_anthropic_key() from public;
revoke all on function public.npp_get_anthropic_key() from anon;
revoke all on function public.npp_get_anthropic_key() from authenticated;
grant execute on function public.npp_get_anthropic_key() to service_role;

-- Atomically takes one letter / doodle / P.P.S. slot and a weighted global slot.
-- letter and pps count as 2 toward the global cap (moderation + reply).
-- Rolls the increments back when a limit is exceeded.
create or replace function public.npp_take_slot(
  p_ip_key text,
  p_kind text,
  p_hour_limit integer,
  p_day_limit integer,
  p_global_limit integer
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_now timestamptz := now();
  v_hour timestamptz := date_trunc('hour', v_now);
  v_day timestamptz := date_trunc('day', v_now);
  v_weight integer;
  v_global integer;
  v_hour_hits integer;
  v_day_hits integer;
  v_hour_bucket text;
  v_day_bucket text;
  v_hour_limit integer;
  v_day_limit integer;
  v_global_limit integer;
begin
  if coalesce(auth.jwt() ->> 'role', '') is distinct from 'service_role' then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  if p_ip_key is null or char_length(p_ip_key) < 8 or char_length(p_ip_key) > 80 then
    return jsonb_build_object('ok', false, 'code', 'refused');
  end if;
  if p_kind not in ('letter', 'doodle', 'pps') then
    return jsonb_build_object('ok', false, 'code', 'refused');
  end if;

  v_hour_limit := least(greatest(coalesce(p_hour_limit, 1), 1), 500);
  v_day_limit := least(greatest(coalesce(p_day_limit, 1), 1), 5000);
  v_global_limit := least(greatest(coalesce(p_global_limit, 1), 1), 100000);
  v_weight := case when p_kind in ('letter', 'pps') then 2 else 1 end;
  v_hour_bucket := p_kind || '_hour';
  v_day_bucket := p_kind || '_day';

  if random() < 0.05 then
    delete from public.npp_rate_limits
    where window_start < v_now - interval '3 days';
  end if;

  insert into public.npp_rate_limits as t (ip_key, bucket, window_start, hits)
  values ('*', 'global_day', v_day, v_weight)
  on conflict (ip_key, bucket, window_start)
  do update set hits = t.hits + v_weight
  returning hits into v_global;

  if v_global > v_global_limit then
    update public.npp_rate_limits
      set hits = greatest(hits - v_weight, 0)
      where ip_key = '*' and bucket = 'global_day' and window_start = v_day;
    return jsonb_build_object('ok', false, 'code', 'rate_limited');
  end if;

  insert into public.npp_rate_limits as t (ip_key, bucket, window_start, hits)
  values (p_ip_key, v_hour_bucket, v_hour, 1)
  on conflict (ip_key, bucket, window_start)
  do update set hits = t.hits + 1
  returning hits into v_hour_hits;

  if v_hour_hits > v_hour_limit then
    update public.npp_rate_limits
      set hits = greatest(hits - 1, 0)
      where ip_key = p_ip_key and bucket = v_hour_bucket and window_start = v_hour;
    update public.npp_rate_limits
      set hits = greatest(hits - v_weight, 0)
      where ip_key = '*' and bucket = 'global_day' and window_start = v_day;
    return jsonb_build_object('ok', false, 'code', 'rate_limited');
  end if;

  insert into public.npp_rate_limits as t (ip_key, bucket, window_start, hits)
  values (p_ip_key, v_day_bucket, v_day, 1)
  on conflict (ip_key, bucket, window_start)
  do update set hits = t.hits + 1
  returning hits into v_day_hits;

  if v_day_hits > v_day_limit then
    update public.npp_rate_limits
      set hits = greatest(hits - 1, 0)
      where ip_key = p_ip_key and bucket = v_day_bucket and window_start = v_day;
    update public.npp_rate_limits
      set hits = greatest(hits - 1, 0)
      where ip_key = p_ip_key and bucket = v_hour_bucket and window_start = v_hour;
    update public.npp_rate_limits
      set hits = greatest(hits - v_weight, 0)
      where ip_key = '*' and bucket = 'global_day' and window_start = v_day;
    return jsonb_build_object('ok', false, 'code', 'rate_limited');
  end if;

  return jsonb_build_object('ok', true, 'hour', v_hour_hits, 'day', v_day_hits);
end;
$$;

comment on function public.npp_take_slot(text, text, integer, integer, integer) is
  'Consumes a North Pole Post rate-limit slot. service_role only. Stores no letter text.';

revoke all on function public.npp_take_slot(text, text, integer, integer, integer) from public;
revoke all on function public.npp_take_slot(text, text, integer, integer, integer) from anon;
revoke all on function public.npp_take_slot(text, text, integer, integer, integer) from authenticated;
grant execute on function public.npp_take_slot(text, text, integer, integer, integer) to service_role;
