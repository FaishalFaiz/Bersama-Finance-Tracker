"use client";

import { useEffect } from "react";
import { Icon } from "@/components/ui/icon";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Surfaced in the browser console + Vercel logs for debugging.
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto max-w-xl">
      <div className="ambient-shadow border-outline-variant/50 bg-surface-container-lowest rounded-2xl border p-6 text-center sm:p-8">
        <div className="bg-error-container text-on-error-container mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl">
          <Icon name="error" className="text-[26px]" />
        </div>
        <h1 className="font-headline-sm text-headline-sm text-on-surface">
          Ada yang tidak beres
        </h1>
        <p className="font-body-md text-body-md text-on-surface-variant mt-2">
          Kami gagal memuat data dasbor Anda. Coba lagi sebentar lagi.
        </p>
        <button
          type="button"
          onClick={reset}
          className="bg-primary-container font-label-lg text-label-lg text-on-primary hover:bg-primary mt-6 inline-flex items-center gap-2 rounded-xl px-4 py-2.5 font-semibold transition-colors"
        >
          <Icon name="refresh" className="text-[18px]" />
          Coba lagi
        </button>
      </div>
    </div>
  );
}
