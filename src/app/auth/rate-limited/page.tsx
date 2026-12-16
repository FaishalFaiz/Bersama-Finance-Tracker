import type { Metadata } from "next";
import { Suspense } from "react";
import RateLimitedPanel from "./panel";

export const metadata: Metadata = {
  title: "Terlalu Banyak Percobaan",
  description: "Tunggu sebentar sebelum mencoba lagi.",
};

export default function RateLimitedPage() {
  return (
    <Suspense fallback={<div className="text-on-surface-variant">Memuat…</div>}>
      <RateLimitedPanel />
    </Suspense>
  );
}
