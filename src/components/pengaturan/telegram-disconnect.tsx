"use client";

import { useState } from "react";
import { disconnectTelegramAction } from "@/actions/telegram";
import { ConfirmDeleteModal } from "@/components/ui/confirm-delete-modal";
import { Icon } from "@/components/ui/icon";

export function TelegramDisconnect() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="border-error/30 text-error hover:bg-error-container/30 font-label-lg text-label-lg inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 font-semibold transition-colors"
      >
        <Icon name="link_off" className="text-[18px]" />
        <span>Putuskan Telegram</span>
      </button>

      {open && (
        <ConfirmDeleteModal
          open
          title="Putuskan Telegram"
          description="Putuskan akun Telegram ini dari akun Bersama Anda? Setelah diputus, pesan dari Telegram tidak lagi tercatat ke akun ini. Anda bisa menghubungkannya kembali lewat kode tautan baru, termasuk ke akun lain."
          confirmLabel="Putuskan"
          onClose={() => setOpen(false)}
          onConfirm={disconnectTelegramAction}
        />
      )}
    </>
  );
}
