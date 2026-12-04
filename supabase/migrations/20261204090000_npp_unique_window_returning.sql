-- North Pole Quill only. Every object is prefixed npp_.
-- This Supabase project is shared with Embive. Do not alter other apps' objects.
--
-- All-time (and any window that starts at or before unique counting began)
-- used to report 0 returning visitors. "Returning" was defined as first_day
-- before the window, and those windows have no earlier history, so everyone
-- was labeled new. When the window includes the start of counting, treat
-- returning as a device seen on more than one Eastern day in the window.
-- Narrower windows (Today, a later custom range) keep the original meaning:
-- first seen before the window vs first seen inside it.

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

  if v_from <= v_started then
    select
      count(*),
      count(*) filter (where x.days = 1),
      count(*) filter (where x.days > 1)
    into v_n, v_new, v_ret
    from (
      select count(*) as days
      from public.npp_visitor_days d
      where d.day >= v_from and d.day <= v_to
      group by d.visitor_hash
    ) x;
  else
    select
      count(distinct d.visitor_hash),
      count(distinct d.visitor_hash) filter (where v.first_day >= v_from and v.first_day <= v_to),
      count(distinct d.visitor_hash) filter (where v.first_day < v_from)
    into v_n, v_new, v_ret
    from public.npp_visitor_days d
    join public.npp_visitors v on v.visitor_hash = d.visitor_hash
    where d.day >= v_from and d.day <= v_to;
  end if;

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
  'North Pole Quill distinct hashed visitors in an inclusive ET-day window. service_role only. Returns counts only, never hashes. Returning is first_day before the window, or, when the window includes the start of unique counting, devices seen on more than one ET day in the window.';
