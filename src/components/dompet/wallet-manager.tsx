"use client";

import { useActionState, useEffect, useState } from "react";
import {
  createWalletAction,
  deleteWalletAction,
  transferWalletAction,
  updateWalletAction,
} from "@/actions/wallets";
import { ConfirmDeleteModal } from "@/components/ui/confirm-delete-modal";
import { Field } from "@/components/ui/field";
import { Icon } from "@/components/ui/icon";
import { Modal } from "@/components/ui/modal";
import { SubmitButton } from "@/components/ui/submit-button";
import { initialFormState } from "@/lib/form-state";
import { formatRupiah } from "@/lib/utils/format";
import type { Wallet } from "@/types/database";

const selectClass =
  "border-outline-variant/60 bg-surface-container-lowest font-body-md text-body-md text-on-surface focus:border-primary-container focus:ring-primary-container/10 w-full rounded-xl border px-4 py-3 shadow-sm transition-colors focus:ring-4 focus:outline-none";

function TransferForm({
  wallets,
  onDone,
}: {
  wallets: Wallet[];
  onDone: () => void;
}) {
  const [state, formAction, pending] = useActionState(
    transferWalletAction,
    initialFormState,
  );
  const [fromId, setFromId] = useState(wallets[0]?.id ?? "");

  useEffect(() => {
    if (state.status === "success") onDone();
  }, [state.status, onDone]);

  const source = wallets.find((wallet) => wallet.id === fromId);
  const targets = wallets.filter((wallet) => wallet.id !== fromId);

  return (
    <form action={formAction} className="space-y-4">
      {state.status === "error" && state.message && (
        <p className="bg-error-container/40 text-on-error-container rounded-lg px-3 py-2 font-caption text-caption">
          {state.message}
        </p>
      )}

      <div className="space-y-1.5">
        <label
          htmlFor="transfer-from"
          className="font-label-lg text-label-lg text-on-surface"
        >
          Dari dompet
        </label>
        <select
          id="transfer-from"
          name="from"
          value={fromId}
          onChange={(event) => setFromId(event.target.value)}
          className={selectClass}
        >
          {wallets.map((wallet) => (
            <option key={wallet.id} value={wallet.id}>
              {wallet.name} · {formatRupiah(Number(wallet.balance))}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="transfer-to"
          className="font-label-lg text-label-lg text-on-surface"
        >
          Ke dompet
        </label>
        <select
          key={fromId}
          id="transfer-to"
          name="to"
          defaultValue={targets[0]?.id ?? ""}
          className={selectClass}
        >
          {targets.map((wallet) => (
            <option key={wallet.id} value={wallet.id}>
              {wallet.name} · {formatRupiah(Number(wallet.balance))}
            </option>
          ))}
        </select>
      </div>

      <Field
        label="Nominal"
        name="amount"
        placeholder="Mis. 500000 atau 500rb"
        icon="swap_horiz"
        inputMode="numeric"
        error={state.fieldErrors?.amount}
        hint={
          source
            ? `Saldo ${source.name}: ${formatRupiah(Number(source.balance))}. Tidak mengubah total saldo.`
            : undefined
        }
        required
      />

      <SubmitButton pending={pending} icon="swap_horiz">
        Pindahkan Saldo
      </SubmitButton>
    </form>
  );
}

function WalletForm({
  wallet,
  maxBalance,
  onDone,
}: {
  wallet?: Wallet;
  /** Sisa saldo utama yang belum dialokasikan ke dompet lain. */
  maxBalance: number;
  onDone: () => void;
}) {
  const action = wallet ? updateWalletAction : createWalletAction;
  const [state, formAction, pending] = useActionState(action, initialFormState);

  useEffect(() => {
    if (state.status === "success") onDone();
  }, [state.status, onDone]);

  const allowance = wallet ? maxBalance + Number(wallet.balance) : maxBalance;

  return (
    <form action={formAction} className="space-y-4">
      {wallet && <input type="hidden" name="id" value={wallet.id} />}

      {state.status === "error" && state.message && (
        <p className="bg-error-container/40 text-on-error-container rounded-lg px-3 py-2 font-caption text-caption">
          {state.message}
        </p>
      )}

      <Field
        label="Nama dompet"
        name="name"
        placeholder="Mis. Dana Darurat"
        defaultValue={wallet?.name ?? ""}
        icon="account_balance_wallet"
        error={state.fieldErrors?.name}
        maxLength={60}
        required
      />
      <Field
        label="Deskripsi (opsional)"
        name="description"
        placeholder="Mis. Untuk kebutuhan mendesak"
        defaultValue={wallet?.description ?? ""}
        icon="notes"
        error={state.fieldErrors?.description}
        maxLength={120}
      />
      <Field
        label="Saldo dompet"
        name="balance"
        placeholder="Mis. 250000 atau 2jt"
        defaultValue={wallet ? String(wallet.balance) : ""}
        icon="payments"
        inputMode="numeric"
        error={state.fieldErrors?.balance}
        hint={`Maksimal ${formatRupiah(allowance)} dari sisa saldo yang belum dialokasikan. Boleh tulis 250000, 250.000, atau 2jt.`}
        required
      />

      <SubmitButton pending={pending} icon={wallet ? "save" : "add"}>
        {wallet ? "Simpan Perubahan" : "Tambah Dompet"}
      </SubmitButton>
    </form>
  );
}

export function WalletManager({
  wallets,
  saldo,
  unallocated,
}: {
  wallets: Wallet[];
  /** Saldo utama (pemasukan - pengeluaran). */
  saldo: number;
  /** Sisa saldo yang belum dibagi ke dompet mana pun. */
  unallocated: number;
}) {
  const [formOpen, setFormOpen] = useState(false);
  const [transferOpen, setTransferOpen] = useState(false);
  const [editing, setEditing] = useState<Wallet | undefined>(undefined);
  const [deleting, setDeleting] = useState<Wallet | undefined>(undefined);
  const [formKey, setFormKey] = useState(0);

  const openCreate = () => {
    setEditing(undefined);
    setFormKey((key) => key + 1);
    setFormOpen(true);
  };

  const openEdit = (wallet: Wallet) => {
    setEditing(wallet);
    setFormKey((key) => key + 1);
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditing(undefined);
  };

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="font-title-md text-title-md text-on-surface">
            Dompet Saya
          </h2>
          <p className="font-caption text-caption text-on-surface-variant">
            Pembagian dari saldo utama · belum dialokasikan{" "}
            <span className="text-on-surface font-semibold tabular-nums">
              {formatRupiah(unallocated)}
            </span>
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {wallets.length >= 2 && (
            <button
              type="button"
              onClick={() => setTransferOpen(true)}
              className="text-on-surface-variant border-outline-variant/60 hover:bg-surface-container-low font-label-md text-label-md inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 transition-colors"
            >
              <Icon name="swap_horiz" className="text-[16px]" />
              <span>Pindahkan</span>
            </button>
          )}
          <button
            type="button"
            onClick={openCreate}
            className="bg-primary-fixed/50 font-label-md text-label-md text-on-primary-fixed-variant hover:bg-primary-fixed inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition-colors"
          >
            <Icon name="add" className="text-[16px]" />
            <span>Tambah Dompet</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-gutter md:grid-cols-3">
        {wallets.length > 0 ? (
          wallets.map((wallet) => {
            const percentOfSaldo =
              saldo > 0 ? (Number(wallet.balance) / saldo) * 100 : 0;

            return (
              <div
                key={wallet.id}
                className="ambient-shadow border-outline-variant/50 bg-surface-container-lowest rounded-xl border p-5 flex flex-col justify-between gap-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-fixed/40 text-primary">
                      <Icon
                        name={wallet.icon ?? "account_balance_wallet"}
                        className="text-[20px]"
                      />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-label-lg text-label-lg text-on-surface truncate">
                        {wallet.name}
                      </h3>
                      {wallet.description && (
                        <p className="font-caption text-caption text-on-surface-variant truncate">
                          {wallet.description}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => openEdit(wallet)}
                      className="text-on-surface-variant hover:bg-surface-container-low hover:text-primary flex h-7 w-7 items-center justify-center rounded-full transition-colors"
                      aria-label={`Ubah ${wallet.name}`}
                    >
                      <Icon name="edit" className="text-[16px]" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleting(wallet)}
                      className="text-on-surface-variant hover:bg-error-container/40 hover:text-error flex h-7 w-7 items-center justify-center rounded-full transition-colors"
                      aria-label={`Hapus ${wallet.name}`}
                    >
                      <Icon name="delete" className="text-[16px]" />
                    </button>
                  </div>
                </div>
                <div className="flex items-baseline justify-between">
                  <span className="font-headline-sm text-headline-sm text-on-surface tabular-nums">
                    {formatRupiah(Number(wallet.balance))}
                  </span>
                  <span className="font-caption text-caption text-on-surface-variant tabular-nums">
                    {percentOfSaldo.toFixed(0)}% dari saldo
                  </span>
                </div>
              </div>
            );
          })
        ) : (
          <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-outline-variant/60 bg-surface-container-low/40 px-6 py-12 text-center md:col-span-3">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary-fixed/40 text-primary">
              <Icon name="account_balance_wallet" className="text-[26px]" />
            </div>
            <p className="font-title-md text-title-md text-on-surface">
              Belum ada dompet
            </p>
            <p className="font-body-md text-body-md text-on-surface-variant">
              Tambah dompet untuk mulai mengelola alokasi dana.
            </p>
          </div>
        )}
      </div>

      <Modal
        open={transferOpen}
        onClose={() => setTransferOpen(false)}
        title="Pindahkan Saldo"
      >
        <TransferForm wallets={wallets} onDone={() => setTransferOpen(false)} />
      </Modal>

      <Modal
        open={formOpen}
        onClose={closeForm}
        title={editing ? "Ubah Dompet" : "Tambah Dompet"}
      >
        <WalletForm key={formKey} wallet={editing} maxBalance={unallocated} onDone={closeForm} />
      </Modal>

      {deleting && (
        <ConfirmDeleteModal
          open
          title="Hapus Dompet"
          description={`Hapus dompet "${deleting.name}"? Transaksi yang memakai dompet ini tidak ikut terhapus, hanya kehilangan label dompet.`}
          onClose={() => setDeleting(undefined)}
          onConfirm={() => deleteWalletAction(deleting.id)}
        />
      )}
    </section>
  );
}
