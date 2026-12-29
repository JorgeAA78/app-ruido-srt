-- ==============================================================================
-- MIGRACIÓN INCREMENTAL SEGURA (EJECUTAR EN SQL EDITOR DE SUPABASE)
-- Agrega `public.user_profiles` y columnas de suscriptor en `user_subscriptions`
-- y `payment_events` SIN perder datos existentes.
-- ==============================================================================

-- 1. Crear tabla de perfiles de usuarios / profesionales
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

drop trigger if exists trg_user_profiles_updated_at on public.user_profiles;
create trigger trg_user_profiles_updated_at
  before update on public.user_profiles
  for each row
  execute function public.set_updated_at();

-- 2. Ampliar `public.user_subscriptions` con los datos del suscriptor
alter table public.user_subscriptions
  add column if not exists subscriber_first_name text not null default '',
  add column if not exists subscriber_last_name text not null default '',
  add column if not exists subscriber_full_name text not null default '',
  add column if not exists subscriber_email text not null default '',
  add column if not exists subscriber_phone text not null default '',
  add column if not exists subscriber_dni_cuit text not null default '',
  add column if not exists amount_ars numeric(12, 2) not null default 0,
  add column if not exists last_payment_id text,
  add column if not exists last_payment_at timestamptz;

create index if not exists idx_user_subscriptions_email
  on public.user_subscriptions (subscriber_email);

-- 3. Ampliar `public.payment_events` con datos del pagador
alter table public.payment_events
  add column if not exists user_id uuid references auth.users (id) on delete set null,
  add column if not exists payer_name text not null default '',
  add column if not exists payer_dni_cuit text not null default '';

create index if not exists idx_payment_events_user_created
  on public.payment_events (user_id, created_at desc);

-- 4. Habilitar RLS y políticas para `public.user_profiles`
alter table public.user_profiles enable row level security;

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

-- 5. Permisos mínimos explícitos
grant select, insert, update on table public.user_profiles to authenticated;
grant all on table public.user_profiles to service_role;
