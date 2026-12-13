import Link from "next/link";
import { Icon } from "@/components/ui/icon";

interface HeroProps {
  telegramUrl: string;
  botHandle: string;
}

export function LandingHero({ telegramUrl, botHandle }: HeroProps) {
  return (
    <section className="hero-backdrop relative overflow-hidden pt-12 pb-20 md:pt-20 md:pb-28">
      <div className="mx-auto max-w-7xl px-6 md:px-8">
        {/* Centered hero copy */}
        <div className="mx-auto max-w-3xl space-y-6 text-center">
          <div className="border-outline-variant/50 bg-surface-container-lowest font-label-md text-label-md text-on-secondary-container inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 shadow-sm">
            <span className="bg-primary-container h-2 w-2 animate-pulse rounded-full" />
            <span>Asisten Keuangan Pribadi via Telegram</span>
          </div>

          <h1 className="font-headline-lg-mobile text-headline-lg-mobile text-on-surface md:font-headline-lg tracking-tight md:text-[44px] md:leading-[52px]">
            Catat Keuangan Semudah Mengirim Pesan di Telegram
          </h1>

          <p className="font-body-lg text-body-lg text-on-surface-variant mx-auto max-w-2xl">
            Cukup kirim pesan seperti{" "}
            <span className="text-on-surface font-medium">
              &quot;makan siang 35 ribu&quot;
            </span>{" "}
            atau foto struk belanja ke Bot Telegram Bersama. Tanpa buka aplikasi baru,
            semua otomatis tercatat dan tampil rapi di dasbor web.
          </p>

          <div className="flex flex-col items-center justify-center gap-4 pt-2 sm:flex-row">
            <a
              href={telegramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="ambient-shadow bg-primary-container font-label-lg text-label-lg text-on-primary hover:bg-primary inline-flex w-full items-center justify-center gap-2 rounded-xl px-7 py-3.5 font-semibold transition-all duration-200 active:scale-95 sm:w-auto"
            >
              <Icon name="send" className="text-[20px]" />
              <span>Mulai Gratis di Telegram</span>
            </a>
            <Link
              href="#cara-kerja"
              className="border-outline-variant/60 bg-surface-container-lowest font-label-lg text-label-lg text-on-surface hover:bg-surface-container-low inline-flex w-full items-center justify-center gap-2 rounded-xl border px-6 py-3.5 shadow-sm transition-all duration-200 sm:w-auto"
            >
              <Icon name="play_circle" className="text-primary text-[20px]" />
              <span>Lihat Cara Kerja</span>
            </Link>
          </div>
        </div>

        {/* Layered dashboard + telegram preview */}
        <div className="relative mx-auto mt-14 max-w-5xl md:mt-20">
          <div className="ambient-shadow border-outline-variant/60 bg-surface-container-lowest/95 relative z-10 rounded-2xl border p-6 backdrop-blur-md md:p-8">
            {/* Dashboard top bar */}
            <div className="border-outline-variant/30 flex flex-wrap items-center justify-between gap-4 border-b pb-6">
              <div className="flex items-center gap-3">
                <div className="bg-primary-container/15 text-primary flex h-10 w-10 items-center justify-center rounded-xl">
                  <Icon name="account_balance_wallet" className="text-[22px]" />
                </div>
                <div>
                  <p className="font-label-md text-label-md text-on-surface-variant">
                    Dasbor Web Bersama
                  </p>
                  <p className="font-title-md text-title-md text-on-surface">
                    Ringkasan Arus Kas • Oktober
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="bg-secondary-container/50 font-label-md text-label-md text-on-secondary-container inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-semibold">
                  <span className="bg-primary-container h-1.5 w-1.5 rounded-full" />
                  Sinkronisasi Telegram Aktif
                </span>
              </div>
            </div>

            {/* Metrics */}
            <div className="grid grid-cols-1 gap-6 py-6 md:grid-cols-3">
              <div className="border-outline-variant/40 bg-surface-container-low/60 rounded-xl border p-4">
                <p className="font-label-md text-label-md text-on-surface-variant">
                  Sisa Saldo
                </p>
                <p className="font-headline-md text-headline-md text-on-surface mt-1 tabular-nums">
                  Rp 4.250.000
                </p>
                <p className="font-caption text-caption text-primary mt-1 flex items-center gap-1">
                  <Icon name="trending_up" className="text-[14px]" />
                  +12% lebih hemat dari bulan lalu
                </p>
              </div>
              <div className="border-outline-variant/40 bg-surface-container-low/60 rounded-xl border p-4">
                <p className="font-label-md text-label-md text-on-surface-variant">
                  Total Pengeluaran
                </p>
                <p className="font-headline-md text-headline-md text-on-surface mt-1 tabular-nums">
                  Rp 1.840.000
                </p>
                <p className="font-caption text-caption text-on-surface-variant mt-1">
                  34 transaksi tercatat otomatis
                </p>
              </div>
              <div className="border-outline-variant/40 bg-surface-container-low/60 rounded-xl border p-4">
                <p className="font-label-md text-label-md text-on-surface-variant">
                  Pemasukan Bulan Ini
                </p>
                <p className="font-headline-md text-headline-md text-on-surface mt-1 tabular-nums">
                  Rp 6.090.000
                </p>
                <p className="font-caption text-caption text-primary mt-1 flex items-center gap-1">
                  <Icon name="check_circle" className="text-[14px]" />
                  Anggaran dalam batas aman
                </p>
              </div>
            </div>

            {/* Chat preview strip */}
            <div className="border-outline-variant/40 bg-surface-container-low/50 flex flex-col items-start justify-between gap-4 rounded-xl border p-4 md:flex-row md:items-center md:p-5">
              <div className="flex items-center gap-3">
                <div className="bg-primary-container text-on-primary flex h-9 w-9 shrink-0 items-center justify-center rounded-full">
                  <Icon name="send" className="text-[18px]" />
                </div>
                <div>
                  <p className="font-label-lg text-label-lg text-on-surface font-semibold">
                    Chat Terbaru • @{botHandle}
                  </p>
                  <p className="font-body-md text-body-md text-on-surface-variant">
                    &quot;
                    <span className="text-on-surface font-medium">
                      makan siang 35 ribu
                    </span>
                    &quot; →{" "}
                    <span className="text-primary font-semibold">Tercatat Rp 35.000</span>{" "}
                    (Makan &amp; Minum)
                  </p>
                </div>
              </div>
              <span className="border-outline-variant/50 bg-surface-container-lowest font-caption text-caption text-on-surface-variant shrink-0 rounded-lg border px-3 py-1">
                Baru saja • 12:34 WIB
              </span>
            </div>
          </div>

          {/* Floating widget: bar chart */}
          <div className="floating-shadow border-outline-variant/60 bg-surface-container-lowest absolute -bottom-6 -left-8 z-20 hidden w-60 rounded-2xl border p-4 lg:block">
            <div className="mb-3 flex items-center justify-between">
              <p className="font-label-md text-label-md text-on-surface font-semibold">
                Rata-rata Pengeluaran
              </p>
              <Icon name="bar_chart" className="text-primary text-[16px]" />
            </div>
            <div className="flex h-20 items-end justify-between gap-2 pt-2">
              <div className="bg-secondary-container/50 h-8 w-full rounded-t-md" />
              <div className="bg-secondary-container/70 h-12 w-full rounded-t-md" />
              <div className="bg-primary-container h-16 w-full rounded-t-md" />
              <div className="bg-secondary-container/60 h-10 w-full rounded-t-md" />
              <div className="bg-primary-container/80 h-14 w-full rounded-t-md" />
              <div className="bg-secondary-container/40 h-7 w-full rounded-t-md" />
            </div>
            <div className="font-caption text-on-surface-variant mt-2 flex justify-between text-[10px]">
              <span>Sen</span>
              <span>Sel</span>
              <span>Rab</span>
              <span>Kam</span>
              <span>Jum</span>
              <span>Sab</span>
            </div>
          </div>

          {/* Floating widget: telegram bubble */}
          <div className="floating-shadow border-outline-variant/60 bg-surface-container-lowest absolute -top-6 -right-6 z-20 hidden w-64 space-y-2.5 rounded-2xl border p-4 lg:block">
            <div className="flex items-center justify-between">
              <span className="bg-secondary-container/60 font-caption text-on-secondary-container rounded-full px-2 py-0.5 text-[11px] font-semibold">
                Telegram Bot
              </span>
              <span className="font-caption text-caption text-on-surface-variant">
                12:34
              </span>
            </div>
            <div className="chat-bubble-user bg-primary-container text-on-primary ml-auto w-fit px-3 py-2 text-xs font-medium">
              makan siang 35 ribu
            </div>
            <div className="chat-bubble-assistant border-outline-variant/40 bg-surface-container-low text-on-surface border px-3 py-2 text-xs">
              <span className="text-primary font-semibold">✓ Tercatat Rp 35.000</span>
              <br />
              Kategori: Makan &amp; Minum
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
