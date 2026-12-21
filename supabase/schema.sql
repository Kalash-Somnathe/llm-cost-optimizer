create table if not exists public.reports (
  id text primary key,
  lines jsonb not null,
  totals jsonb not null,
  created_at timestamptz not null default now()
);

create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  report_id text references public.reports(id) on delete set null,
  email text not null,
  company text,
  role text,
  spend_band text,
  kind text not null check (kind in ('report', 'price_alert', 'meterline')),
  created_at timestamptz not null default now()
);

create table if not exists public.rate_limits (
  bucket text primary key,
  count integer not null default 0,
  reset_at timestamptz not null
);

alter table public.reports enable row level security;
alter table public.leads enable row level security;
alter table public.rate_limits enable row level security;

create or replace function public.consume_quota(
  p_bucket text,
  p_limit integer,
  p_window_seconds integer
)
returns table (allowed boolean, current_count integer, reset_at timestamptz)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_now timestamptz := now();
  v_reset timestamptz := v_now + make_interval(secs => p_window_seconds);
  v_row public.rate_limits%rowtype;
begin
  insert into public.rate_limits (bucket, count, reset_at)
  values (p_bucket, 1, v_reset)
  on conflict (bucket) do update
    set count = case when public.rate_limits.reset_at <= v_now then 1 else public.rate_limits.count + 1 end,
        reset_at = case when public.rate_limits.reset_at <= v_now then v_reset else public.rate_limits.reset_at end
  returning * into v_row;

  return query select (v_row.count <= p_limit), v_row.count, v_row.reset_at;
end;
$$;

revoke all on function public.consume_quota(text, integer, integer) from public, anon, authenticated;
grant execute on function public.consume_quota(text, integer, integer) to service_role;

grant usage on schema public to service_role;
grant all on table public.reports, public.leads, public.rate_limits to service_role;
