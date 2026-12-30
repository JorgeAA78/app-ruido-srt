-- ==============================================================================
-- ESQUEMA POSTGRESQL / SUPABASE PARA APP RUIDO PWA (RES. S.R.T. N° 85/12)
-- Incluye: Perfiles Profesionales, Protocolos, Suscripciones y Auditoría de Pagos.
-- Cumple con mejores prácticas de Postgres y Seguridad RLS de Supabase.
-- ==============================================================================

create extension if not exists pgcrypto;

-- 1. Tabla de perfiles profesionales / datos del usuario registrado y suscriptor
create table if not exists public.user_profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  first_name text not null default '',
  last_name text not null default '',
  full_name text generated always as (trim(first_name || ' ' || last_name)) stored,
  email text not null default '',
  phone text not null default '',
  dni_cuit text not null default '',
  registration_number text not null default '',
  profession_title text not null default '',
  company_name text not null default '',
  province text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_user_profiles_email
  on public.user_profiles (email);

-- 2. Tabla principal de protocolos de medición de ruido laboral
create table if not exists public.noise_protocols (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  client_protocol_id text unique,
  criterion text not null default 'tabla_guia_srt'
    check (criterion in ('tabla_guia_srt', 'formula_3db')),

  -- Datos del establecimiento (campos 1 al 6)
  razon_social text not null,
  cuit text not null,
  direccion text not null default '',
  localidad text not null default '',
  provincia text not null default '',
  codigo_postal text not null default '',

  -- Datos generales de medición (campos 7 al 16)
  measurement_date date not null,
  valid_until date generated always as ((measurement_date + interval '12 months')::date) stored,
  instrument_info text not null default '',
  calibration_date date,

  -- Payload completo estructurado (Hojas 1/3, 2/3, 3/3, mediciones, adjuntos y profesional)
  payload jsonb not null,

  -- Resumen calculado para búsquedas rápidas en tablero
  total_points integer not null default 0,
  non_compliant_points integer not null default 0,
  overall_complies boolean not null default true,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_noise_protocols_user_updated
  on public.noise_protocols (user_id, updated_at desc);

create index if not exists idx_noise_protocols_user_cuit
  on public.noise_protocols (user_id, cuit);

create index if not exists idx_noise_protocols_valid_until
  on public.noise_protocols (user_id, valid_until);

-- 3. Tabla de suscripciones (Gratuito, Por 1 Informe, Abono Mensual y Abono Anual)
create table if not exists public.user_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users (id) on delete cascade,
  plan_tier text not null default 'free' check (plan_tier in ('free', 'single_report', 'pro')),
  status text not null default 'inactive' check (status in ('active', 'inactive', 'past_due', 'canceled', 'expired')),
  billing_cycle text check (billing_cycle in ('single_report', 'monthly', 'annual')),
  report_credits integer not null default 0,
  provider text not null default 'free' check (provider in ('free', 'mercadopago', 'stripe', 'manual')),
  external_subscription_id text,
  current_period_end timestamptz,

  -- Datos completos del suscriptor para gestión administrativa y facturación
  subscriber_first_name text not null default '',
  subscriber_last_name text not null default '',
  subscriber_full_name text not null default '',
  subscriber_email text not null default '',
  subscriber_phone text not null default '',
  subscriber_dni_cuit text not null default '',
  amount_ars numeric(12, 2) not null default 0,
  last_payment_id text,
  last_payment_at timestamptz,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_user_subscriptions_status
  on public.user_subscriptions (user_id, plan_tier, status);

create index if not exists idx_user_subscriptions_email
  on public.user_subscriptions (subscriber_email);

create index if not exists idx_user_subscriptions_external_id
  on public.user_subscriptions (external_subscription_id)
  where external_subscription_id is not null;

-- 4. Tabla de eventos de pago (solo escritura/lectura desde backend webhook con service_role)
create table if not exists public.payment_events (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users (id) on delete set null,
  provider text not null,
  external_payment_id text not null,
  payer_name text not null default '',
  payer_email text,
  payer_dni_cuit text not null default '',
  amount numeric(12, 2) not null default 0,
  currency text not null default 'ARS',
  status text not null,
  raw_payload jsonb not null,
  created_at timestamptz not null default now(),
  unique (provider, external_payment_id)
);

create index if not exists idx_payment_events_user_created
  on public.payment_events (user_id, created_at desc);

-- 5. Tabla de informes desbloqueados con crédito "Por 1 Informe" (bloqueo por C.U.I.T.)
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

-- Trigger genérico para updated_at (SECURITY INVOKER)
create or replace function public.set_updated_at()
returns trigger
language plpgsql
security invoker
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_user_profiles_updated_at on public.user_profiles;
create trigger trg_user_profiles_updated_at
  before update on public.user_profiles
  for each row
  execute function public.set_updated_at();

drop trigger if exists trg_noise_protocols_updated_at on public.noise_protocols;
create trigger trg_noise_protocols_updated_at
  before update on public.noise_protocols
  for each row
  execute function public.set_updated_at();

drop trigger if exists trg_user_subscriptions_updated_at on public.user_subscriptions;
create trigger trg_user_subscriptions_updated_at
  before update on public.user_subscriptions
  for each row
  execute function public.set_updated_at();

-- ==============================================================================
-- SEGURIDAD: ROW LEVEL SECURITY (RLS)
-- ==============================================================================
alter table public.user_profiles enable row level security;
alter table public.noise_protocols enable row level security;
alter table public.user_subscriptions enable row level security;
alter table public.payment_events enable row level security;
alter table public.unlocked_reports enable row level security;

-- Políticas de user_profiles (el usuario gestiona solo su propio perfil)
drop policy if exists "user_profiles_select_own" on public.user_profiles;
create policy "user_profiles_select_own"
  on public.user_profiles for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "user_profiles_insert_own" on public.user_profiles;
create policy "user_profiles_insert_own"
  on public.user_profiles for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "user_profiles_update_own" on public.user_profiles;
create policy "user_profiles_update_own"
  on public.user_profiles for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Políticas de noise_protocols (acceso estricto al propietario autenticado)
drop policy if exists "noise_protocols_select_own" on public.noise_protocols;
create policy "noise_protocols_select_own"
  on public.noise_protocols for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "noise_protocols_insert_own" on public.noise_protocols;
create policy "noise_protocols_insert_own"
  on public.noise_protocols for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "noise_protocols_update_own" on public.noise_protocols;
create policy "noise_protocols_update_own"
  on public.noise_protocols for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "noise_protocols_delete_own" on public.noise_protocols;
create policy "noise_protocols_delete_own"
  on public.noise_protocols for delete to authenticated
  using ((select auth.uid()) = user_id);

-- Políticas de user_subscriptions:
-- El usuario puede LEER su propia suscripción, pero NO puede modificarse el plan desde el cliente.
-- Las actualizaciones de plan las realiza exclusivamente el webhook de pagos en servidor (service_role).
drop policy if exists "user_subscriptions_select_own" on public.user_subscriptions;
create policy "user_subscriptions_select_own"
  on public.user_subscriptions for select to authenticated
  using ((select auth.uid()) = user_id);

-- Políticas de unlocked_reports:
-- El usuario puede LEER sus propios informes desbloqueados; solo el servidor (service_role) puede registrar el consumo del crédito.
drop policy if exists "unlocked_reports_select_own" on public.unlocked_reports;
create policy "unlocked_reports_select_own"
  on public.unlocked_reports for select to authenticated
  using ((select auth.uid()) = user_id);

-- payment_events: sin políticas para anon/authenticated (solo accesible desde el servidor con service_role)

-- Permisos explícitos mínimos para Data API (usuarios autenticados bajo RLS + servidor service_role)
grant usage on schema public to authenticated, service_role;
grant select, insert, update on table public.user_profiles to authenticated;
grant select, insert, update, delete on table public.noise_protocols to authenticated;
grant select on table public.user_subscriptions to authenticated;
grant select on table public.unlocked_reports to authenticated;

grant all on table public.user_profiles to service_role;
grant all on table public.noise_protocols to service_role;
grant all on table public.user_subscriptions to service_role;
grant all on table public.payment_events to service_role;
grant all on table public.unlocked_reports to service_role;
grant usage, select on all sequences in schema public to service_role;

revoke all on table public.payment_events from anon, authenticated;
