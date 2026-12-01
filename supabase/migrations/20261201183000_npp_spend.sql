-- North Pole Quill only. Every object is prefixed npp_.
-- This Supabase project is shared with Embive. Do not alter other apps' objects.

-- Monthly Anthropic spend, in USD. month_key is an America/New_York calendar
-- month (YYYY-MM). No letter text is stored.
create table public.npp_spend (
  month_key text not null primary key
    check (month_key ~ '^\d{4}-\d{2}$'),
  total_usd numeric(12, 6) not null default 0
    check (total_usd >= 0),
  updated_at timestamptz not null default now()
);

comment on table public.npp_spend is
  'North Pole Quill monthly Anthropic spend in USD, keyed by America/New_York calendar month (YYYY-MM). No letter text is stored.';

alter table public.npp_spend enable row level security;

-- No policies: anon and authenticated cannot see rows. RLS is not FORCEd so the
-- function owner (the migration role) can write from the security-definer RPCs.
-- The Data API is not granted to browser roles below.

revoke all on table public.npp_spend from public;
revoke all on table public.npp_spend from anon;
revoke all on table public.npp_spend from authenticated;
grant select, insert, update, delete on table public.npp_spend to service_role;

-- Current America/New_York calendar month as YYYY-MM.
create or replace function public.npp_current_month_key()
returns text
language sql
stable
set search_path = public
as $$
  select to_char((now() at time zone 'America/New_York'), 'YYYY-MM');
$$;

comment on function public.npp_current_month_key() is
  'America/New_York calendar month as YYYY-MM. Used by npp spend RPCs.';

revoke all on function public.npp_current_month_key() from public;
revoke all on function public.npp_current_month_key() from anon;
revoke all on function public.npp_current_month_key() from authenticated;
grant execute on function public.npp_current_month_key() to service_role;

-- True when this month's spend leaves at least p_reserve_usd (default $0.10)
-- under p_cap_usd. service_role only.
create or replace function public.npp_spend_under_cap(
  p_cap_usd numeric,
  p_reserve_usd numeric default 0.10
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_month text := public.npp_current_month_key();
  v_spent numeric(12, 6);
  v_cap numeric(12, 6);
  v_reserve numeric(12, 6);
  v_remaining numeric(12, 6);
begin
  if coalesce(auth.jwt() ->> 'role', '') is distinct from 'service_role' then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  if p_cap_usd is null or p_cap_usd < 0 or p_cap_usd > 1000000 then
    return jsonb_build_object('ok', false, 'code', 'refused');
  end if;

  v_cap := p_cap_usd;
  v_reserve := greatest(coalesce(p_reserve_usd, 0), 0);

  select s.total_usd into v_spent
  from public.npp_spend as s
  where s.month_key = v_month;

  v_spent := coalesce(v_spent, 0);
  v_remaining := v_cap - v_spent;

  if v_remaining < v_reserve then
    return jsonb_build_object(
      'ok', false,
      'code', 'rate_limited',
      'spent', v_spent,
      'remaining', v_remaining
    );
  end if;

  return jsonb_build_object(
    'ok', true,
    'spent', v_spent,
    'remaining', v_remaining
  );
end;
$$;

comment on function public.npp_spend_under_cap(numeric, numeric) is
  'Checks whether this America/New_York month is under the Anthropic spend cap. service_role only.';

revoke all on function public.npp_spend_under_cap(numeric, numeric) from public;
revoke all on function public.npp_spend_under_cap(numeric, numeric) from anon;
revoke all on function public.npp_spend_under_cap(numeric, numeric) from authenticated;
grant execute on function public.npp_spend_under_cap(numeric, numeric) to service_role;

-- Atomically adds a positive USD amount to this month's spend. service_role only.
create or replace function public.npp_add_spend(p_usd numeric)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_month text := public.npp_current_month_key();
  v_total numeric(12, 6);
begin
  if coalesce(auth.jwt() ->> 'role', '') is distinct from 'service_role' then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  -- A single model call should be well under a dollar; reject absurd values
  -- rather than writing them.
  if p_usd is null or p_usd <= 0 or p_usd > 10 then
    return jsonb_build_object('ok', false, 'code', 'refused');
  end if;

  insert into public.npp_spend as t (month_key, total_usd, updated_at)
  values (v_month, p_usd, now())
  on conflict (month_key)
  do update set
    total_usd = t.total_usd + excluded.total_usd,
    updated_at = now()
  returning t.total_usd into v_total;

  return jsonb_build_object('ok', true, 'spent', v_total);
end;
$$;

comment on function public.npp_add_spend(numeric) is
  'Adds a USD amount to this America/New_York month''s Anthropic spend. service_role only.';

revoke all on function public.npp_add_spend(numeric) from public;
revoke all on function public.npp_add_spend(numeric) from anon;
revoke all on function public.npp_add_spend(numeric) from authenticated;
grant execute on function public.npp_add_spend(numeric) to service_role;
