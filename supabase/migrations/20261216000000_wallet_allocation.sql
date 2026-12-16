-- ============================================================
-- Migrasi: dompet = alokasi dari saldo
--
-- Saldo utama = pemasukan - pengeluaran (semua transaksi `confirmed`).
-- Dompet adalah pembagian dari saldo itu, sehingga:
--   * total semua dompet tidak boleh melebihi saldo utama
--   * pengeluaran/pemasukan yang ditandai ke sebuah dompet otomatis
--     mengubah saldo dompet tersebut
--
-- Aman dijalankan berulang kali di Supabase SQL Editor.
-- ============================================================

-- Efek satu transaksi terhadap saldo dompet terkait.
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

-- Jaga saldo dompet tetap sinkron saat transaksi dibuat, diubah, atau dihapus.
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

-- Ringkasan saldo sepanjang waktu (pemasukan - pengeluaran).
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

-- Hitung ulang saldo semua dompet dari transaksi (untuk memperbaiki data lama).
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
