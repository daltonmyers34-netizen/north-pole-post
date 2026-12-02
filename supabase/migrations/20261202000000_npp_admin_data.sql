-- North Pole Quill only. Every object is prefixed npp_.
-- Dashboard v2: one service_role-only read that returns anonymous events for a
-- window plus server counters, spend, and all-time totals. Events hold no names,
-- letter text, IPs, or cookies (see npp_events).
create or replace function public.npp_admin_data(
  p_from timestamptz,
  p_to timestamptz,
  p_limit integer default 60000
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
    ), 0)
  );
end;
$$;

comment on function public.npp_admin_data(timestamptz, timestamptz, integer) is
  'North Pole Quill dashboard read. service_role only. Anonymous events and counters; no letter text.';

revoke all on function public.npp_admin_data(timestamptz, timestamptz, integer) from public, anon, authenticated;
grant execute on function public.npp_admin_data(timestamptz, timestamptz, integer) to service_role;
