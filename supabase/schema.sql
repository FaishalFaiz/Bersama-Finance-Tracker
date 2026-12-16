-- ============================================================
-- Bersama — Finance Tracker
-- Supabase schema (tables, indexes, RLS, triggers, realtime)
-- Run this once in the Supabase SQL Editor.
-- ============================================================

-- ── Enums ────────────────────────────────────────────
do $$
begin
  if not exists (select 1 from pg_type where typname = 'transaction_type') then
    create type public.transaction_type as enum ('income', 'expense');
  end if;
  if not exists (select 1 from pg_type where typname = 'transaction_source') then
    create type public.transaction_source as enum ('text', 'photo', 'web');
  end if;
  if not exists (select 1 from pg_type where typname = 'transaction_status') then
    create type public.transaction_status as enum ('pending', 'confirmed', 'cancelled');
  end if;
  if not exists (select 1 from pg_type where typname = 'identity_provider') then
    create type public.identity_provider as enum ('telegram', 'whatsapp');
  end if;
end $$;

-- ── Tables ───────────────────────────────────────────

-- profiles: one row per auth user
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  email text,
  avatar_url text,
  consent_accepted_at timestamptz,
  onboarded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- identities: channel identities (telegram, whatsapp) linked to an account
create table if not exists public.identities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  provider public.identity_provider not null,
  external_id text not null,
  username text,
  created_at timestamptz not null default now(),
  unique (provider, external_id)
);

-- link_codes: one-time linking codes (stored as hash)
create table if not exists public.link_codes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  code_hash text not null,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

-- categories: per-user categories (copied from defaults at signup)
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  name text not null,
  type public.transaction_type not null,
  icon text,
  is_default boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, type, name)
);

-- wallets: fund allocations ("dompet")
create table if not exists public.wallets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  name text not null,
  description text,
  icon text,
  balance bigint not null default 0,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- transactions: the ledger
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  type public.transaction_type not null,
  amount bigint not null check (amount >= 0),
  category_id uuid references public.categories (id) on delete set null,
  wallet_id uuid references public.wallets (id) on delete set null,
  merchant text,
  description text,
  occurred_at timestamptz not null default now(),
  source public.transaction_source not null default 'text',
  channel public.identity_provider,
  status public.transaction_status not null default 'confirmed',
  source_message_id text,
  raw_input text,
  ai_confidence numeric(4, 3),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- budgets: monthly per-category limits
create table if not exists public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  category_id uuid not null references public.categories (id) on delete cascade,
  amount bigint not null check (amount >= 0),
  period_start date not null,
  period_end date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, category_id, period_start)
);

-- merchant_rules: learn merchant -> category from user corrections
create table if not exists public.merchant_rules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  merchant text not null,
  merchant_normalized text not null,
  category_id uuid not null references public.categories (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, merchant_normalized)
);

-- usage_counters: daily AI request usage per user
create table if not exists public.usage_counters (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  day date not null default current_date,
  ai_requests integer not null default 0,
  updated_at timestamptz not null default now(),
  unique (user_id, day)
);

-- processed_updates: telegram/webhook deduplication (service role only)
create table if not exists public.processed_updates (
  channel public.identity_provider not null,
  external_update_id text not null,
  processed_at timestamptz not null default now(),
  primary key (channel, external_update_id)
);

-- ── Indexes ──────────────────────────────────────────
create index if not exists transactions_user_occurred_idx
  on public.transactions (user_id, occurred_at desc);
create index if not exists transactions_user_category_idx
  on public.transactions (user_id, category_id);
create index if not exists transactions_user_status_idx
  on public.transactions (user_id, status);
create unique index if not exists transactions_source_msg_uniq
  on public.transactions (channel, source_message_id)
  where source_message_id is not null;

create index if not exists categories_user_idx on public.categories (user_id);
create index if not exists budgets_user_period_idx on public.budgets (user_id, period_start);
create index if not exists wallets_user_idx on public.wallets (user_id);
create index if not exists identities_user_idx on public.identities (user_id);
create index if not exists link_codes_hash_idx on public.link_codes (code_hash);

-- ── updated_at trigger ───────────────────────────────
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
declare
  t text;
begin
  foreach t in array array['profiles','categories','wallets','transactions','budgets','merchant_rules','usage_counters'] loop
    execute format('drop trigger if exists set_updated_at on public.%I;', t);
    execute format(
      'create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at();',
      t
    );
  end loop;
end $$;

-- ── Default categories + signup bootstrap ────────────
create or replace function public.seed_default_categories(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.categories (user_id, name, type, icon, is_default, sort_order)
  values
    (p_user_id, 'Makanan & Minuman', 'expense', 'restaurant',        true, 1),
    (p_user_id, 'Belanja',           'expense', 'shopping_bag',      true, 2),
    (p_user_id, 'Transportasi',      'expense', 'directions_car',    true, 3),
    (p_user_id, 'Tagihan',           'expense', 'receipt',           true, 4),
    (p_user_id, 'Hiburan',           'expense', 'movie',             true, 5),
    (p_user_id, 'Kesehatan',         'expense', 'health_and_safety', true, 6),
    (p_user_id, 'Lainnya',           'expense', 'category',          true, 7),
    (p_user_id, 'Gaji Bulanan',      'income',  'payments',          true, 1),
    (p_user_id, 'Bonus',             'income',  'redeem',            true, 2),
    (p_user_id, 'Investasi',         'income',  'show_chart',        true, 3),
    (p_user_id, 'Lainnya',           'income',  'category',          true, 4)
  on conflict (user_id, type, name) do nothing;
end;
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, display_name, consent_accepted_at)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'display_name', split_part(coalesce(new.email, 'pengguna'), '@', 1)),
    case
      when (new.raw_user_meta_data ->> 'consent_accepted') = 'true' then now()
      else null
    end
  )
  on conflict (id) do nothing;

  perform public.seed_default_categories(new.id);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ── Dompet = alokasi dari saldo ───────────────────────
-- Saldo utama = pemasukan - pengeluaran (semua transaksi confirmed).
-- Transaksi yang punya wallet_id otomatis mengubah saldo dompet itu.
create or replace function public.wallet_effect(
  p_wallet_id uuid,
  p_type public.transaction_type,
  p_amount bigint,
  p_status public.transaction_status
)
returns bigint
language sql
immutable
as $$
  select case
    when p_wallet_id is null then 0::bigint
    when p_status <> 'confirmed' then 0::bigint
    when p_type = 'income' then p_amount
    else -p_amount
  end;
$$;

create or replace function public.sync_wallet_balance()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_old bigint := 0;
  v_new bigint := 0;
begin
  if tg_op = 'INSERT' then
    v_new := public.wallet_effect(new.wallet_id, new.type, new.amount, new.status);
    if v_new <> 0 then
      update public.wallets set balance = balance + v_new where id = new.wallet_id;
    end if;
    return null;
  end if;

  if tg_op = 'UPDATE' then
    v_old := public.wallet_effect(old.wallet_id, old.type, old.amount, old.status);
    v_new := public.wallet_effect(new.wallet_id, new.type, new.amount, new.status);
    if v_old <> 0 then
      update public.wallets set balance = balance - v_old where id = old.wallet_id;
    end if;
    if v_new <> 0 then
      update public.wallets set balance = balance + v_new where id = new.wallet_id;
    end if;
    return null;
  end if;

  v_old := public.wallet_effect(old.wallet_id, old.type, old.amount, old.status);
  if v_old <> 0 then
    update public.wallets set balance = balance - v_old where id = old.wallet_id;
  end if;
  return null;
end;
$$;

drop trigger if exists sync_wallet_balance_trg on public.transactions;
create trigger sync_wallet_balance_trg
  after insert or update or delete on public.transactions
  for each row execute function public.sync_wallet_balance();

create or replace function public.user_lifetime_summary(p_user_id uuid)
returns table (income bigint, expense bigint, balance bigint)
language sql
stable
security invoker
set search_path = public
as $$
  select
    coalesce(sum(case when type = 'income' then amount else 0 end), 0)::bigint as income,
    coalesce(sum(case when type = 'expense' then amount else 0 end), 0)::bigint as expense,
    coalesce(sum(case when type = 'income' then amount else -amount end), 0)::bigint as balance
  from public.transactions
  where user_id = p_user_id
    and status = 'confirmed';
$$;

create or replace function public.recalculate_wallet_balances(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.wallets w
     set balance = coalesce(
       (
         select sum(public.wallet_effect(t.wallet_id, t.type, t.amount, t.status))
           from public.transactions t
          where t.wallet_id = w.id
            and t.user_id = p_user_id
       ),
       0
     )
   where w.user_id = p_user_id;
end;
$$;

-- ── Row Level Security ───────────────────────────────
alter table public.profiles          enable row level security;
alter table public.identities        enable row level security;
alter table public.link_codes        enable row level security;
alter table public.categories        enable row level security;
alter table public.wallets           enable row level security;
alter table public.transactions      enable row level security;
alter table public.budgets           enable row level security;
alter table public.merchant_rules    enable row level security;
alter table public.usage_counters    enable row level security;
alter table public.processed_updates enable row level security;

-- profiles
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id);
drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert with check (auth.uid() = id);
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

-- Generic owner policies for user-scoped tables
do $$
declare
  t text;
begin
  foreach t in array array['identities','link_codes','categories','wallets','transactions','budgets','merchant_rules','usage_counters'] loop
    execute format('drop policy if exists "%s_select_own" on public.%I;', t, t);
    execute format('create policy "%s_select_own" on public.%I for select using (auth.uid() = user_id);', t, t);

    execute format('drop policy if exists "%s_insert_own" on public.%I;', t, t);
    execute format('create policy "%s_insert_own" on public.%I for insert with check (auth.uid() = user_id);', t, t);

    execute format('drop policy if exists "%s_update_own" on public.%I;', t, t);
    execute format('create policy "%s_update_own" on public.%I for update using (auth.uid() = user_id) with check (auth.uid() = user_id);', t, t);

    execute format('drop policy if exists "%s_delete_own" on public.%I;', t, t);
    execute format('create policy "%s_delete_own" on public.%I for delete using (auth.uid() = user_id);', t, t);
  end loop;
end $$;

-- processed_updates: no policies on purpose -> only service_role (RLS bypass) touches it.

-- ── Grants ───────────────────────────────────────────
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to authenticated, service_role;

-- ── Realtime ─────────────────────────────────────────
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'transactions'
  ) then
    alter publication supabase_realtime add table public.transactions;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'budgets'
  ) then
    alter publication supabase_realtime add table public.budgets;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'wallets'
  ) then
    alter publication supabase_realtime add table public.wallets;
  end if;
end $$;
