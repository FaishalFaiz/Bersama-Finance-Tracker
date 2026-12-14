"use client";

import { useState, useTransition } from "react";
import { Modal } from "@/components/ui/modal";
import { Icon } from "@/components/ui/icon";
import type { FormState } from "@/lib/form-state";

export function ConfirmDeleteModal({
  open,
  title,
  description,
  confirmLabel = "Hapus",
  onClose,
  onConfirm,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  onClose: () => void;
  onConfirm: () => Promise<FormState>;
}) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const handleConfirm = () => {
    setError(null);
    startTransition(async () => {
      const result = await onConfirm();
      if (result.status === "error") {
        setError(result.message ?? "Gagal menghapus. Coba lagi.");
        return;
      }
      onClose();
    });
  };

  return (
    <Modal open={open} onClose={onClose} title={title}>
      <div className="space-y-4">
        <p className="font-body-md text-body-md text-on-surface-variant">
          {description}
        </p>
        {error && (
          <p className="bg-error-container/40 text-on-error-container rounded-lg px-3 py-2 font-caption text-caption">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={pending}
            className="border-outline-variant/50 bg-surface-container-lowest font-label-md text-label-md text-on-surface-variant hover:bg-surface-container-low rounded-lg border px-4 py-2.5 transition-colors disabled:opacity-60"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={pending}
            className="bg-error font-label-md text-label-md text-on-error hover:bg-error/90 inline-flex items-center gap-2 rounded-lg px-4 py-2.5 font-semibold transition-colors disabled:opacity-60"
          >
            {pending ? (
              <span className="border-on-error/40 border-t-on-error h-4 w-4 animate-spin rounded-full border-2" />
            ) : (
              <Icon name="delete" className="text-[18px]" />
            )}
            <span>{confirmLabel}</span>
          </button>
        </div>
      </div>
    </Modal>
  );
}
