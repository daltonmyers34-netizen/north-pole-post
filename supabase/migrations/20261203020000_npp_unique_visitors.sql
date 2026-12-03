-- North Pole Quill only. Every object is prefixed npp_.
-- This Supabase project is shared with Embive. Do not alter other apps' objects.
--
-- Privacy-friendly unique visitors. The browser keeps a random device id in
-- localStorage. The server stores only a salted one-way hash of that id, plus
-- the America/New_York days it was seen. No raw ids, IPs, cookies, names, or
-- letter text. Range counts are distinct hashes in the window, not a sum of
-- daily counts. Unique counting starts the day the first row is written.

create table public.npp_visitors (
  visitor_hash text primary key check (visitor_hash ~ '^[a-f0-9]{32}$'),
  first_day date not null
);

comment on table public.npp_visitors is
  'North Pole Quill anonymous unique visitors. visitor_hash is a salted one-way hash of a random localStorage id. first_day is the America/New_York day it was first seen. No raw ids, IPs, names, or letter text.';

create table public.npp_visitor_days (
  day date not null,
  visitor_hash text not null check (visitor_hash ~ '^[a-f0-9]{32}$'),
  primary key (day, visitor_hash)
);

comment on table public.npp_visitor_days is
  'North Pole Quill days a hashed visitor was seen, in America/New_York. Used to count distinct visitors in a range. No raw ids, IPs, names, or letter text.';

create index npp_visitor_days_hash_idx on public.npp_visitor_days (visitor_hash);

do $$
declare t text;
begin
  foreach t in array array['npp_visitors', 'npp_visitor_days'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on table public.%I from public', t);
    execute format('revoke all on table public.%I from anon', t);
    execute format('revoke all on table public.%I from authenticated', t);
    execute format('grant select, insert, update, delete on table public.%I to service_role', t);
  end loop;
end
$$;

-- Distinct visitors, new, and returning in an inclusive ET-day window.
-- New = first_day falls in the window. Returning = first_day is before it.
-- partial is true when the window starts before unique counting began.
create or replace function public.npp_unique_window(p_from date, p_to date)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_from date := coalesce(p_from, '-infinity'::date);
  v_to date := coalesce(p_to, 'infinity'::date);
  v_started date;
  v_n bigint;
  v_new bigint;
  v_ret bigint;
begin
  if coalesce(auth.jwt() ->> 'role', '') is distinct from 'service_role' then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  select min(day) into v_started from public.npp_visitor_days;

  if v_started is null or v_to < v_started or v_from > v_to then
    return jsonb_build_object(
      'n', 0, 'new', 0, 'returning', 0,
      'partial', v_started is not null and v_from < v_started,
      'empty', true
    );
  end if;

  select
    count(distinct d.visitor_hash),
    count(distinct d.visitor_hash) filter (where v.first_day >= v_from and v.first_day <= v_to),
    count(distinct d.visitor_hash) filter (where v.first_day < v_from)
  into v_n, v_new, v_ret
  from public.npp_visitor_days d
  join public.npp_visitors v on v.visitor_hash = d.visitor_hash
  where d.day >= v_from and d.day <= v_to;

  return jsonb_build_object(
    'n', coalesce(v_n, 0),
    'new', coalesce(v_new, 0),
    'returning', coalesce(v_ret, 0),
    'partial', v_from < v_started,
    'empty', coalesce(v_n, 0) = 0
  );
end;
$$;

comment on function public.npp_unique_window(date, date) is
  'North Pole Quill distinct hashed visitors in an inclusive ET-day window. service_role only. Returns counts only, never hashes.';

revoke all on function public.npp_unique_window(date, date) from public, anon, authenticated;
grant execute on function public.npp_unique_window(date, date) to service_role;

-- Records one browser event after throttles. Optional p_visitor_hash (already
-- salted by the edge function) is stored once per ET day on page_view.
drop function if exists public.npp_track(text, text, text, text, jsonb);

create or replace function public.npp_track(
  p_ip_key text,
  p_name text,
  p_session text,
  p_ref text,
  p_props jsonb,
  p_visitor_hash text default null
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_day date;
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
    delete from public.npp_visitor_days where day < public.npp_et_day(now() - interval '540 days');
  end if;

  insert into public.npp_events (name, session_id, ref, props)
  values (p_name, p_session, nullif(p_ref, ''), coalesce(p_props, '{}'::jsonb));

  if p_name = 'page_view' and p_visitor_hash ~ '^[a-f0-9]{32}$' then
    v_day := public.npp_et_day(now());
    insert into public.npp_visitors (visitor_hash, first_day)
    values (p_visitor_hash, v_day)
    on conflict (visitor_hash) do nothing;
    insert into public.npp_visitor_days (day, visitor_hash)
    values (v_day, p_visitor_hash)
    on conflict (day, visitor_hash) do nothing;
  end if;

  return jsonb_build_object('ok', true);
end;
$$;

comment on function public.npp_track(text, text, text, text, jsonb, text) is
  'North Pole Quill anonymous event writer. service_role only. Optional p_visitor_hash is a salted hash, stored per ET day for unique counts.';

revoke all on function public.npp_track(text, text, text, text, jsonb, text) from public, anon, authenticated;
grant execute on function public.npp_track(text, text, text, text, jsonb, text) to service_role;

-- Dashboard read. p_split, when set, is the start of the current window so
-- unique counts can be returned for current and previous ranges separately.
drop function if exists public.npp_admin_data(timestamptz, timestamptz, integer);

create or replace function public.npp_admin_data(
  p_from timestamptz,
  p_to timestamptz,
  p_limit integer default 60000,
  p_split timestamptz default null
) returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_from timestamptz := coalesce(p_from, '-infinity'::timestamptz);
  v_to timestamptz := coalesce(p_to, 'infinity'::timestamptz);
  v_limit integer := least(greatest(coalesce(p_limit, 60000), 1), 100000);
  v_events jsonb;
  v_count bigint;
  v_day_from date;
  v_day_to date;
  v_cur_from date;
  v_cur_to date;
  v_prev_from date;
  v_prev_to date;
  v_started date;
begin
  if coalesce(auth.jwt() ->> 'role', '') is distinct from 'service_role' then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  select count(*) into v_count from public.npp_events where created_at >= v_from and created_at < v_to;

  -- Compact rows: [epoch ms, name, session, ref, props]. Newest rows win when capped.
  select coalesce(jsonb_agg(jsonb_build_array(
      (extract(epoch from e.created_at) * 1000)::bigint, e.name, e.session_id, e.ref, e.props
    ) order by e.created_at), '[]'::jsonb)
    into v_events
  from (
    select created_at, name, session_id, ref, props
    from public.npp_events
    where created_at >= v_from and created_at < v_to
    order by created_at desc
    limit v_limit
  ) e;

  v_day_from := case when p_from is null then null else public.npp_et_day(p_from) end;
  v_day_to := case when p_to is null then public.npp_et_day(now()) else public.npp_et_day(p_to - interval '1 millisecond') end;

  if p_split is not null then
    v_prev_from := v_day_from;
    v_prev_to := public.npp_et_day(p_split - interval '1 millisecond');
    v_cur_from := public.npp_et_day(p_split);
    v_cur_to := v_day_to;
  else
    v_cur_from := v_day_from;
    v_cur_to := v_day_to;
    v_prev_from := null;
    v_prev_to := null;
  end if;

  select min(day) into v_started from public.npp_visitor_days;

  return jsonb_build_object(
    'generated_at', (extract(epoch from now()) * 1000)::bigint,
    'events', v_events,
    'event_count', v_count,
    'truncated', v_count > v_limit,
    'daily', (
      select coalesce(jsonb_agg(jsonb_build_object('day', day, 'metric', metric, 'n', n, 'usd', usd) order by day, metric), '[]'::jsonb)
      from public.npp_daily
      where day >= case when p_from is null then '-infinity'::date else public.npp_et_day(p_from) end
        and day <= case when p_to is null then 'infinity'::date else public.npp_et_day(p_to) end
    ),
    'daily_all', (
      select coalesce(jsonb_object_agg(metric, jsonb_build_object('n', n, 'usd', usd)), '{}'::jsonb)
      from (select metric, sum(n) n, sum(usd) usd from public.npp_daily group by metric) x
    ),
    'totals_all', (
      select coalesce(jsonb_object_agg(name, c), '{}'::jsonb)
      from (select name, count(*) c from public.npp_events group by name) x
    ),
    'sessions_all', (select count(distinct session_id) from public.npp_events where name = 'page_view'),
    'first_event', (select (extract(epoch from min(created_at)) * 1000)::bigint from public.npp_events),
    'spend', (
      select coalesce(jsonb_agg(jsonb_build_object('month', month_key, 'total_usd', total_usd, 'updated_at', updated_at) order by month_key desc), '[]'::jsonb)
      from public.npp_spend
    ),
    'month', public.npp_current_month_key(),
    'global_today', coalesce((
      select hits from public.npp_rate_limits
      where ip_key = '*' and bucket = 'global_day' and window_start = date_trunc('day', now())
    ), 0),
    'unique', jsonb_build_object(
      'started', v_started,
      'all', (select count(*) from public.npp_visitors),
      'current', public.npp_unique_window(v_cur_from, v_cur_to),
      'previous', case when p_split is null then null else public.npp_unique_window(v_prev_from, v_prev_to) end,
      'days', (
        select coalesce(jsonb_agg(jsonb_build_object(
            'day', x.day, 'n', x.n, 'new', x.neu, 'returning', x.ret
          ) order by x.day), '[]'::jsonb)
        from (
          select d.day,
            count(*)::int as n,
            count(*) filter (where v.first_day = d.day)::int as neu,
            count(*) filter (where v.first_day < d.day)::int as ret
          from public.npp_visitor_days d
          join public.npp_visitors v on v.visitor_hash = d.visitor_hash
          where d.day >= coalesce(v_day_from, '-infinity'::date)
            and d.day <= v_day_to
          group by d.day
        ) x
      )
    )
  );
end;
$$;

comment on function public.npp_admin_data(timestamptz, timestamptz, integer, timestamptz) is
  'North Pole Quill dashboard read. service_role only. Anonymous events, counters, and unique visitor counts; no letter text or visitor hashes.';

revoke all on function public.npp_admin_data(timestamptz, timestamptz, integer, timestamptz) from public, anon, authenticated;
grant execute on function public.npp_admin_data(timestamptz, timestamptz, integer, timestamptz) to service_role;
