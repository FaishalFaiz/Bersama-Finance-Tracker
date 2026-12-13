import Link from "next/link";
import { Icon } from "@/components/ui/icon";

const months = [
  { label: "Mei", height: "45%", bar: "bg-secondary-container/60", active: false },
  { label: "Jun", height: "65%", bar: "bg-secondary-container/80", active: false },
  { label: "Jul", height: "55%", bar: "bg-primary-container/70", active: false },
  { label: "Agu", height: "85%", bar: "bg-primary-container", active: true },
  { label: "Sep", height: "60%", bar: "bg-secondary-container/70", active: false },
  { label: "Okt", height: "72%", bar: "bg-primary-container/85", active: false },
];

export function HowItWorksSection() {
  return (
    <section id="cara-kerja" className="bg-surface-container-low/40 py-20 md:py-28">
      <div className="mx-auto max-w-7xl px-6 md:px-8">
        <div className="mx-auto mb-14 max-w-2xl space-y-3 text-center">
          <span className="bg-secondary-container/40 font-label-md text-label-md text-primary inline-block rounded-full px-3 py-1">
            Cara Kerja &amp; Fitur
          </span>
          <h2 className="font-headline-md text-headline-md text-on-surface md:font-headline-lg md:text-headline-lg">
            Semua Kemudahan dalam Satu Alur
          </h2>
          <p className="font-body-lg text-body-lg text-on-surface-variant">
            Dirancang agar mencatat keuangan terasa ringan, cepat, dan bebas stres setiap
            hari.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {/* Bento 1: chat */}
          <div className="ambient-shadow border-outline-variant/50 bg-surface-container-lowest flex flex-col justify-between space-y-6 rounded-2xl border p-6">
            <div className="border-outline-variant/30 bg-surface-container-low/70 space-y-2.5 rounded-xl border p-4">
              <div className="flex justify-end">
                <div className="chat-bubble-user bg-primary-container text-on-primary px-3 py-1.5 text-xs font-medium">
                  kopi susu 28rb
                </div>
              </div>
              <div className="flex justify-start">
                <div className="chat-bubble-assistant border-outline-variant/40 bg-surface-container-lowest text-on-surface border px-3 py-1.5 text-xs">
                  <span className="text-primary font-semibold">✓ Tercatat Rp 28.000</span>{" "}
                  • Minuman
                </div>
              </div>
            </div>
            <div>
              <h3 className="font-title-md text-title-md text-on-surface mb-1.5">
                Catat via Chat Telegram
              </h3>
              <p className="font-body-md text-body-md text-on-surface-variant">
                Ketik pesan santai seperti berbicara dengan teman. AI langsung mengenali
                nominal dan kategorinya.
              </p>
            </div>
          </div>

          {/* Bento 2: receipt */}
          <div className="ambient-shadow border-outline-variant/50 bg-surface-container-lowest flex flex-col justify-between space-y-6 rounded-2xl border p-6">
            <div className="border-outline-variant/30 bg-surface-container-low/70 flex items-center gap-3 rounded-xl border p-4">
              <div className="border-outline-variant/50 bg-surface-container-lowest text-primary flex h-14 w-12 shrink-0 flex-col items-center justify-center rounded-lg border">
                <Icon name="receipt_long" className="text-[22px]" />
              </div>
              <div className="flex-1 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-label-md text-label-md text-on-surface font-semibold">
                    Struk Minimarket
                  </span>
                  <span className="bg-secondary-container/60 font-caption text-on-secondary-container rounded px-1.5 py-0.5 text-[10px] font-semibold">
                    AI Scan
                  </span>
                </div>
                <p className="font-caption text-caption text-on-surface-variant">
                  Total: <span className="text-on-surface font-semibold">Rp 84.500</span>{" "}
                  • Belanja
                </p>
              </div>
            </div>
            <div>
              <h3 className="font-title-md text-title-md text-on-surface mb-1.5">
                Baca Foto Struk Otomatis
              </h3>
              <p className="font-body-md text-body-md text-on-surface-variant">
                Cukup foto struk belanja atau tagihan, sistem mengekstrak total dan
                rinciannya secara otomatis.
              </p>
            </div>
          </div>

          {/* Bento 3: budget */}
          <div className="ambient-shadow border-outline-variant/50 bg-surface-container-lowest flex flex-col justify-between space-y-6 rounded-2xl border p-6">
            <div className="border-outline-variant/30 bg-surface-container-low/70 space-y-3 rounded-xl border p-4">
              <div className="flex items-center justify-between">
                <span className="font-label-md text-label-md text-on-surface font-semibold">
                  Anggaran Makan
                </span>
                <span className="font-caption text-caption text-primary font-semibold">
                  65% terpakai
                </span>
              </div>
              <div className="bg-surface-container-highest h-2.5 w-full overflow-hidden rounded-full">
                <div className="bg-primary-container h-full w-[65%] rounded-full" />
              </div>
              <p className="font-caption text-caption text-on-surface-variant">
                Sisa Rp 700.000 dari Rp 2.000.000
              </p>
            </div>
            <div>
              <h3 className="font-title-md text-title-md text-on-surface mb-1.5">
                Target Anggaran &amp; Pengingat
              </h3>
              <p className="font-body-md text-body-md text-on-surface-variant">
                Pantau batas pengeluaran bulanan Anda dan dapatkan pengingat lembut
                sebelum anggaran terlewati.
              </p>
            </div>
          </div>

          {/* Bento 4: wide report */}
          <div className="ambient-shadow border-outline-variant/50 bg-surface-container-lowest grid grid-cols-1 items-center gap-6 rounded-2xl border p-6 md:col-span-2 md:grid-cols-12 md:p-8 lg:col-span-3">
            <div className="space-y-2 md:col-span-5">
              <span className="bg-secondary-container/40 font-label-md text-label-md text-primary inline-block rounded-full px-2.5 py-1">
                Dasbor Web
              </span>
              <h3 className="font-headline-sm text-headline-sm text-on-surface">
                Laporan Bulanan Rapi
              </h3>
              <p className="font-body-md text-body-md text-on-surface-variant leading-relaxed">
                Semua catatan dari Telegram tersusun otomatis menjadi grafik dan ringkasan
                kategori yang bersih, bebas iklan, dan nyaman dipandang. Lihat{" "}
                <Link href="/login" className="text-primary font-medium hover:underline">
                  contoh dasbor
                </Link>
                .
              </p>
            </div>
            <div className="border-outline-variant/40 bg-surface-container-low/60 flex h-36 items-end justify-between gap-3 rounded-xl border p-5 md:col-span-7">
              {months.map((month) => (
                <div
                  key={month.label}
                  className="flex h-full flex-1 flex-col items-center justify-end gap-1.5"
                >
                  <div
                    className={`w-full max-w-[36px] rounded-t-lg ${month.bar}`}
                    style={{ height: month.height }}
                  />
                  <span
                    className={`font-caption text-[11px] ${
                      month.active
                        ? "text-on-surface font-semibold"
                        : "text-on-surface-variant"
                    }`}
                  >
                    {month.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
