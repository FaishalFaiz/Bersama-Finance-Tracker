"use client";

import { useActionState, useState } from "react";
import { deleteAccountAction } from "@/actions/account";
import { Field } from "@/components/ui/field";
import { Icon } from "@/components/ui/icon";
import { Modal } from "@/components/ui/modal";
import { SubmitButton } from "@/components/ui/submit-button";
import { initialFormState } from "@/lib/form-state";

export function DeleteAccountButton() {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(
    deleteAccountAction,
    initialFormState,
  );

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="border-error/30 text-error hover:bg-error-container/30 font-label-lg text-label-lg inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 font-semibold transition-colors"
      >
        <Icon name="delete_forever" className="text-[18px]" />
        <span>Hapus Akun</span>
      </button>

      <Modal
        open={open}
        onClose={() => {
          if (!pending) setOpen(false);
        }}
        title="Hapus Akun Permanen"
      >
        <div className="space-y-4">
          <div className="bg-error-container/40 text-on-error-container rounded-lg px-3 py-2 font-body-md text-body-md">
            Tindakan ini tidak bisa dibatalkan. Semua kategori, dompet,
            transaksi, anggaran, dan tautan Telegram akan terhapus permanen.
          </div>

          <p className="font-caption text-caption text-on-surface-variant">
            Ingin menyimpan arsip dulu? Unduh data Anda sebagai JSON sebelum
            melanjutkan.
          </p>

          <form action={formAction} className="space-y-4">
            {state.status === "error" && state.message && (
              <p className="bg-error-container/40 text-on-error-container font-caption text-caption rounded-lg px-3 py-2">
                {state.message}
              </p>
            )}

            <Field
              label="Ketik HAPUS untuk konfirmasi"
              name="confirm"
              placeholder="HAPUS"
              icon="warning"
              error={state.fieldErrors?.confirm}
              autoComplete="off"
              required
            />

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setOpen(false)}
                disabled={pending}
                className="border-outline-variant/50 bg-surface-container-lowest font-label-md text-label-md text-on-surface-variant hover:bg-surface-container-low rounded-xl border px-4 py-3 font-semibold transition-colors disabled:opacity-60"
              >
                Batal
              </button>
              <div className="flex-1">
                <SubmitButton pending={pending} icon="delete_forever">
                  Hapus Permanen
                </SubmitButton>
              </div>
            </div>
          </form>
        </div>
      </Modal>
    </>
  );
}
