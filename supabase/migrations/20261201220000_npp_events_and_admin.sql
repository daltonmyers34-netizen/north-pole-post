-- North Pole Quill only. Every object is prefixed npp_.
-- This Supabase project is shared with Embive. Do not alter other apps' objects.
--
-- First-party, privacy-safe usage counts for the admin dashboard.
-- Nothing here holds a name, letter text, IP address, or cookie.

-- ---------- browser events ----------
-- session_id is a random per-tab value from sessionStorage. ref is a referrer
-- hostname only. props is a small JSON of coarse values (mode, kind, ...).
create table public.npp_events (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  name text not null check (name ~ '^[a-z_]{2,32}$'),
  session_id text not null check (session_id ~ '^[a-z0-9]{8,24}$'),
  ref text check (ref is null or char_length(ref) <= 60),
  props jsonb not null default '{}'::jsonb check (jsonb_typeof(props) = 'object' and pg_column_size(props) <= 400)
);

comment on table public.npp_events is
  'North Pole Quill anonymous usage events. No names, letter text, IPs, or cookies. session_id is random per tab; ref is a referrer hostname.';

create index npp_events_created_idx on public.npp_events (created_at);
create index npp_events_name_created_idx on public.npp_events (name, created_at);

-- ---------- server-side daily counters ----------
-- One row per ET day and metric. usd is model cost for cost_* metrics.
create table public.npp_daily (
  day date not null,
  metric text not null check (metric ~ '^[a-z_]{2,32}$'),
  n bigint not null default 0 check (n >= 0),
  usd numeric(12, 6) not null default 0 check (usd >= 0),
  primary key (day, metric)
);

comment on table public.npp_daily is
  'North Pole Quill server counters per America/New_York day: letters processed, refusals, rate limits, and model cost. No letter text.';

-- ---------- short-lived throttles ----------
-- key is a salted one-way hash (or a fixed label), never a raw address.
-- Rows are deleted after a few hours.
create table public.npp_track_limits (
  key text not null check (char_length(key) between 1 and 90),
  window_start timestamptz not null,
  hits integer not null default 0 check (hits >= 0),
  primary key (key, window_start)
);

create index npp_track_limits_window_idx on public.npp_track_limits (window_start);

do $$
declare t text;
begin
  foreach t in array array['npp_events', 'npp_daily', 'npp_track_limits'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on table public.%I from public', t);
    execute format('revoke all on table public.%I from anon', t);
    execute format('revoke all on table public.%I from authenticated', t);
    execute format('grant select, insert, update, delete on table public.%I to service_role', t);
  end loop;
end
$$;

-- ---------- helpers ----------
create or replace function public.npp_et_day(p_ts timestamptz default now())
returns date
language sql
stable
set search_path = public
as $$
  select (p_ts at time zone 'America/New_York')::date;
$$;

revoke all on function public.npp_et_day(timestamptz) from public, anon, authenticated;
grant execute on function public.npp_et_day(timestamptz) to service_role;

-- Counts one hit in a fixed window. Returns true while within the limit.
create or replace function public.npp_hit(p_key text, p_window_seconds integer, p_limit integer)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_win timestamptz;
  v_hits integer;
begin
  if coalesce(auth.jwt() ->> 'role', '') is distinct from 'service_role' then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if p_key is null or char_length(p_key) > 90 then return false; end if;
  p_window_seconds := least(greatest(coalesce(p_window_seconds, 60), 1), 86400);
  v_win := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);

  if random() < 0.02 then
    delete from public.npp_track_limits where window_start < now() - interval '6 hours';
  end if;

  insert into public.npp_track_limits as t (key, window_start, hits)
  values (p_key, v_win, 1)
  on conflict (key, window_start) do update set hits = t.hits + 1
  returning hits into v_hits;

  return v_hits <= p_limit;
end;
$$;

revoke all on function public.npp_hit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.npp_hit(text, integer, integer) to service_role;

-- Records one browser event after per-connection and site-wide throttles.
-- Returns {ok: true} or {ok: false, code: 'rate_limited'}.
create or replace function public.npp_track(
  p_ip_key text,
  p_name text,
  p_session text,
  p_ref text,
  p_props jsonb
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if coalesce(auth.jwt() ->> 'role', '') is distinct from 'service_role' then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  if not public.npp_hit('trk:*', 60, 300) then
    return jsonb_build_object('ok', false, 'code', 'rate_limited');
  end if;
  if not public.npp_hit('trk:' || left(coalesce(p_ip_key, 'x'), 80), 60, 60) then
    return jsonb_build_object('ok', false, 'code', 'rate_limited');
  end if;

  if random() < 0.001 then
    delete from public.npp_events where created_at < now() - interval '540 days';
  end if;

  insert into public.npp_events (name, session_id, ref, props)
  values (p_name, p_session, nullif(p_ref, ''), coalesce(p_props, '{}'::jsonb));
  return jsonb_build_object('ok', true);
end;
$$;

revoke all on function public.npp_track(text, text, text, text, jsonb) from public, anon, authenticated;
grant execute on function public.npp_track(text, text, text, text, jsonb) to service_role;

-- Adds to a daily counter (America/New_York day). Used by the santa function.
create or replace function public.npp_bump(p_metric text, p_n integer default 1, p_usd numeric default 0)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if coalesce(auth.jwt() ->> 'role', '') is distinct from 'service_role' then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if p_metric is null or p_metric !~ '^[a-z_]{2,32}$' then return; end if;
  insert into public.npp_daily as d (day, metric, n, usd)
  values (public.npp_et_day(), p_metric, greatest(coalesce(p_n, 0), 0), greatest(coalesce(p_usd, 0), 0))
  on conflict (day, metric) do update
    set n = d.n + excluded.n, usd = d.usd + excluded.usd;
end;
$$;

revoke all on function public.npp_bump(text, integer, numeric) from public, anon, authenticated;
grant execute on function public.npp_bump(text, integer, numeric) to service_role;

-- Reads the admin password hash stored with:
--   select vault.create_secret('<hash>', 'npp_admin_password_hash');
create or replace function public.npp_get_admin_hash()
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_hash text;
begin
  if coalesce(auth.jwt() ->> 'role', '') is distinct from 'service_role' then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  select s.decrypted_secret into v_hash
  from vault.decrypted_secrets as s
  where s.name = 'npp_admin_password_hash'
  order by s.created_at desc
  limit 1;
  return v_hash;
end;
$$;

revoke all on function public.npp_get_admin_hash() from public, anon, authenticated;
grant execute on function public.npp_get_admin_hash() to service_role;

-- ---------- dashboard numbers ----------
-- p_from null means all time. All counts are over browser events plus the
-- server counters in the same window (by ET day).
create or replace function public.npp_range_stats(p_from timestamptz)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_from timestamptz := coalesce(p_from, '-infinity'::timestamptz);
  v_day date := case when p_from is null then '-infinity'::date else public.npp_et_day(p_from) end;
  v_counts jsonb;
  v_funnel jsonb;
  v_refs jsonb;
  v_src jsonb;
  v_server jsonb;
begin
  select coalesce(jsonb_object_agg(name, c), '{}'::jsonb) into v_counts
  from (select name, count(*) c from public.npp_events where created_at >= v_from group by name) x;

  with s as (
    select session_id,
      bool_or(name = 'page_view') pv,
      bool_or(name = 'gate_entered') ge,
      bool_or(name = 'letter_started') ls,
      bool_or(name = 'letter_sent') lsent,
      bool_or(name = 'reply_shown') rs
    from public.npp_events where created_at >= v_from group by session_id
  )
  select jsonb_build_object(
    'visit', count(*) filter (where pv),
    'gate', count(*) filter (where pv and ge),
    'started', count(*) filter (where pv and ge and ls),
    'sent', count(*) filter (where pv and ge and ls and lsent),
    'reply', count(*) filter (where pv and ge and ls and lsent and rs)
  ) into v_funnel from s;

  select coalesce(jsonb_agg(jsonb_build_object('ref', ref, 'sessions', c) order by c desc, ref), '[]'::jsonb) into v_refs
  from (
    select coalesce(ref, '(direct or hidden)') as ref, count(distinct session_id) c
    from public.npp_events where name = 'page_view' and created_at >= v_from
    group by 1 order by c desc, 1 limit 12
  ) x;

  select coalesce(jsonb_agg(jsonb_build_object('src', src, 'sessions', c) order by c desc, src), '[]'::jsonb) into v_src
  from (
    select props ->> 'src' as src, count(distinct session_id) c
    from public.npp_events
    where name = 'page_view' and created_at >= v_from and props ? 'src'
    group by 1 order by c desc, 1 limit 12
  ) x;

  select coalesce(jsonb_object_agg(metric, jsonb_build_object('n', n, 'usd', usd)), '{}'::jsonb) into v_server
  from (select metric, sum(n) n, sum(usd) usd from public.npp_daily where day >= v_day group by metric) x;

  return jsonb_build_object(
    'events', v_counts,
    'funnel', v_funnel,
    'referrers', v_refs,
    'sources', v_src,
    'server', v_server,
    'donate', jsonb_build_object(
      'stripe', (select count(*) from public.npp_events where name = 'donate_click' and props ->> 'to' = 'stripe' and created_at >= v_from),
      'venmo', (select count(*) from public.npp_events where name = 'donate_click' and props ->> 'to' = 'venmo' and created_at >= v_from)
    ),
    'modes', (select coalesce(jsonb_object_agg(m, c), '{}'::jsonb) from (
      select coalesce(props ->> 'mode', 'type') m, count(*) c from public.npp_events
      where name = 'letter_sent' and created_at >= v_from group by 1) y)
  );
end;
$$;

revoke all on function public.npp_range_stats(timestamptz) from public, anon, authenticated;
grant execute on function public.npp_range_stats(timestamptz) to service_role;

create or replace function public.npp_admin_stats()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_today date := public.npp_et_day();
  v_start_today timestamptz := (public.npp_et_day()::timestamp at time zone 'America/New_York');
  v_start_week timestamptz := ((public.npp_et_day() - 6)::timestamp at time zone 'America/New_York');
  v_start_30 timestamptz := ((public.npp_et_day() - 29)::timestamp at time zone 'America/New_York');
  v_daily jsonb;
  v_spend jsonb;
  v_first timestamptz;
begin
  if coalesce(auth.jwt() ->> 'role', '') is distinct from 'service_role' then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  select coalesce(jsonb_agg(row_to_json(r) order by r.day), '[]'::jsonb) into v_daily
  from (
    select d::date as day,
      coalesce(e.sessions, 0) as sessions,
      coalesce(e.letters, 0) as letters,
      coalesce(e.replies, 0) as replies,
      coalesce(s.processed, 0) as processed,
      coalesce(s.limited, 0) as limited,
      coalesce(s.cost, 0) as cost
    from generate_series(v_today - 29, v_today, interval '1 day') d
    left join (
      select public.npp_et_day(created_at) as dy,
        count(distinct session_id) filter (where name = 'page_view') sessions,
        count(*) filter (where name = 'letter_sent') letters,
        count(*) filter (where name = 'reply_shown') replies
      from public.npp_events where created_at >= v_start_30 group by 1
    ) e on e.dy = d::date
    left join (
      select npp_daily.day as dy,
        sum(n) filter (where metric = 'req_letter') processed,
        sum(n) filter (where metric in ('rate_limited', 'budget_stop')) limited,
        sum(usd) filter (where metric like 'cost\_%') cost
      from public.npp_daily where npp_daily.day >= v_today - 29 group by npp_daily.day
    ) s on s.dy = d::date
  ) r;

  select jsonb_build_object('month', month_key, 'total_usd', total_usd, 'updated_at', updated_at)
    into v_spend
  from public.npp_spend where month_key = public.npp_current_month_key();

  select min(created_at) into v_first from public.npp_events;

  return jsonb_build_object(
    'generated_at', now(),
    'today', v_today,
    'first_event', v_first,
    'ranges', jsonb_build_object(
      'today', public.npp_range_stats(v_start_today),
      'week', public.npp_range_stats(v_start_week),
      'all', public.npp_range_stats(null)
    ),
    'daily', v_daily,
    'spend', coalesce(v_spend, jsonb_build_object('month', public.npp_current_month_key(), 'total_usd', 0))
  );
end;
$$;

revoke all on function public.npp_admin_stats() from public, anon, authenticated;
grant execute on function public.npp_admin_stats() to service_role;
