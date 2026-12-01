-- Do not clamp the $0.10 reserve to the cap. A cap below the reserve
-- (including $0) must refuse every letter, so remaining < reserve still holds.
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
