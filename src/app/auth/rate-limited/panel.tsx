"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Alert } from "@/components/ui/alert";

function formatDuration(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  if (minutes > 0 && seconds > 0) return `${minutes} menit ${seconds} detik`;
  if (minutes > 0) return `${minutes} menit`;
  return `${seconds} detik`;
}

export default function RateLimitedPanel() {
  const searchParams = useSearchParams();
  const initial = Number.parseInt(searchParams.get("retryAfter") ?? "60", 10);
  const [remaining, setRemaining] = useState(Number.isFinite(initial) ? initial : 60);

  useEffect(() => {
    if (remaining <= 0) return;
    const timer = setInterval(() => {
      setRemaining((value) => (value > 0 ? value - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [remaining]);

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="font-headline-md text-headline-md text-on-surface tracking-tight">
          Terlalu banyak percobaan
        </h1>
        <p className="font-body-md text-body-md text-on-surface-variant">
          Demi keamanan akun, kami membatasi jumlah percobaan dalam waktu singkat.
        </p>
      </div>

      <Alert tone="info">
        {remaining > 0 ? (
          <>
            Coba lagi dalam{" "}
            <span className="text-on-surface font-semibold tabular-nums">
              {formatDuration(remaining)}
            </span>
            .
          </>
        ) : (
          <>Anda sudah bisa mencoba lagi sekarang.</>
        )}
      </Alert>

      <div className="space-y-3">
        <Link
          href="/login"
          aria-disabled={remaining > 0}
          className={
            remaining > 0
              ? "bg-surface-container font-label-lg text-label-lg text-on-surface-variant pointer-events-none inline-flex w-full items-center justify-center gap-2 rounded-xl px-6 py-3 font-semibold opacity-70"
              : "ambient-shadow bg-primary-container font-label-lg text-label-lg text-on-primary hover:bg-primary inline-flex w-full items-center justify-center gap-2 rounded-xl px-6 py-3 font-semibold transition-colors"
          }
        >
          Kembali ke halaman masuk
        </Link>
        <Link
          href="/"
          className="font-label-lg text-label-lg text-on-surface-variant hover:text-primary inline-flex w-full items-center justify-center rounded-xl px-6 py-3 transition-colors"
        >
          Ke beranda
        </Link>
      </div>
    </div>
  );
}
