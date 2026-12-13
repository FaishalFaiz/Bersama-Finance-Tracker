import { Icon } from "@/components/ui/icon";

const benefits = [
  "Pencatatan Instan di Telegram",
  "Kategorisasi AI Otomatis",
  "Tanpa Instal Aplikasi Baru",
  "Dasbor Web Tenang & Bersih",
];

interface BenefitsSectionProps {
  botHandle: string;
}

export function BenefitsSection({ botHandle }: BenefitsSectionProps) {
  return (
    <section
      id="kelebihan"
      className="border-outline-variant/30 bg-surface-container-lowest border-t py-20 md:py-28"
    >
      <div className="mx-auto max-w-7xl px-6 md:px-8">
        <div className="mx-auto mb-14 max-w-2xl space-y-3 text-center">
          <span className="bg-secondary-container/40 font-label-md text-label-md text-primary inline-block rounded-full px-3 py-1">
            Kelebihan Utama
          </span>
          <h2 className="font-headline-md text-headline-md text-on-surface md:font-headline-lg md:text-headline-lg">
            Dirancang untuk Ketahanan Finansial
          </h2>
        </div>

        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <div className="space-y-2 lg:col-span-5">
            {benefits.map((benefit, index) => (
              <div
                key={benefit}
                className={
                  index === 0
                    ? "border-outline-variant/50 bg-surface-container-low font-title-md text-title-md text-on-surface flex items-center gap-3 rounded-xl border p-4 shadow-sm"
                    : "font-title-md text-title-md text-on-surface-variant hover:bg-surface-container-low/50 flex items-center gap-3 rounded-xl p-4 transition-colors"
                }
              >
                {index === 0 && <span className="text-primary font-bold">→</span>}
                <span>{benefit}</span>
              </div>
            ))}
          </div>

          <div className="lg:col-span-7">
            <div className="border-outline-variant/40 from-secondary-container/35 via-primary-container/15 to-surface-container-low rounded-2xl border bg-linear-to-br p-6 md:p-10">
              <div className="ambient-shadow border-outline-variant/50 bg-surface-container-lowest/95 space-y-5 rounded-2xl border p-6 backdrop-blur-md">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="bg-primary-container text-on-primary flex h-9 w-9 items-center justify-center rounded-xl">
                      <Icon name="send" className="text-[18px]" />
                    </div>
                    <div>
                      <p className="font-title-md text-title-md text-on-surface">
                        Bersama Smart Ledger
                      </p>
                      <p className="font-caption text-caption text-on-surface-variant">
                        Terhubung ke @{botHandle}
                      </p>
                    </div>
                  </div>
                  <span className="bg-secondary-container/60 font-caption text-caption text-on-secondary-container rounded-full px-2.5 py-1 font-semibold">
                    Aktif
                  </span>
                </div>

                <div className="from-primary to-primary-container text-on-primary flex flex-col justify-between gap-4 rounded-xl bg-linear-to-r p-5 sm:flex-row sm:items-center">
                  <div>
                    <p className="font-caption text-caption text-on-primary/80">
                      Saldo Bersih Bulan Ini
                    </p>
                    <p className="font-headline-md mt-0.5 text-[26px] font-bold tabular-nums">
                      Rp 4.250.000
                    </p>
                  </div>
                  <div className="text-left sm:text-right">
                    <p className="font-caption text-caption text-on-primary/80">
                      Status Anggaran
                    </p>
                    <p className="font-label-lg text-label-lg font-semibold">
                      Aman &amp; Terkendali
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div className="border-outline-variant/30 bg-surface-container-low/70 rounded-xl border p-3">
                    <p className="font-caption text-caption text-on-surface-variant">
                      Transaksi Hari Ini
                    </p>
                    <p className="font-title-md text-title-md text-on-surface mt-0.5">
                      Rp 63.000
                    </p>
                  </div>
                  <div className="border-outline-variant/30 bg-surface-container-low/70 rounded-xl border p-3">
                    <p className="font-caption text-caption text-on-surface-variant">
                      Waktu Pencatatan
                    </p>
                    <p className="font-title-md text-title-md text-primary mt-0.5">
                      3.2 Detik
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
