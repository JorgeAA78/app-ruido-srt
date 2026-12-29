-- ==============================================================================
-- MIGRACIÓN INCREMENTAL: MEMBRESÍA "POR 1 INFORME" ($10.000) + BLOQUEO POR C.U.I.T.
-- Ejecutar en SQL Editor de Supabase (segura e idempotente, no borra datos existentes).
-- ==============================================================================

alter table public.user_subscriptions
  add column if not exists report_credits integer not null default 0;

alter table public.user_subscriptions
  drop constraint if exists user_subscriptions_plan_tier_check;

alter table public.user_subscriptions
  add constraint user_subscriptions_plan_tier_check
  check (plan_tier in ('free', 'single_report', 'pro'));

alter table public.user_subscriptions
  drop constraint if exists user_subscriptions_billing_cycle_check;

alter table public.user_subscriptions
  add constraint user_subscriptions_billing_cycle_check
  check (billing_cycle in ('single_report', 'monthly', 'annual'));

-- Tabla de informes desbloqueados por C.U.I.T. (evita reutilizar 1 pago en múltiples empresas)
create table if not exists public.unlocked_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  protocol_id text not null,
  cuit_normalized text not null,
  cuit_formatted text not null default '',
  razon_social text not null default '',
  unlocked_at timestamptz not null default now(),
  unique (user_id, cuit_normalized)
);

create index if not exists idx_unlocked_reports_user_cuit
  on public.unlocked_reports (user_id, cuit_normalized);

alter table public.unlocked_reports enable row level security;

drop policy if exists "unlocked_reports_select_own" on public.unlocked_reports;
create policy "unlocked_reports_select_own"
  on public.unlocked_reports for select to authenticated
  using ((select auth.uid()) = user_id);

grant select on table public.unlocked_reports to authenticated;
grant all on table public.unlocked_reports to service_role;
