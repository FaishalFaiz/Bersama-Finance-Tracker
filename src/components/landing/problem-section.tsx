import { Icon } from "@/components/ui/icon";

const problems = [
  {
    icon: "apps",
    title: "Ribet Buka Aplikasi",
    body: "Harus membuka aplikasi khusus, menunggu loading, lalu menekan banyak tombol hanya untuk satu transaksi kopi.",
  },
  {
    icon: "receipt",
    title: "Struk Menumpuk",
    body: "Niatnya dicatat nanti malam di rumah, tapi struk keburu hilang, kusut di dompet, atau tintanya memudar.",
  },
];

export function ProblemSection() {
  return (
    <section
      id="masalah"
      className="border-outline-variant/30 bg-surface-container-lowest border-y py-20 md:py-28"
    >
      <div className="mx-auto max-w-7xl px-6 md:px-8">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          <div className="space-y-10 lg:col-span-6">
            <div className="space-y-4">
              <span className="bg-tertiary-fixed/60 font-label-md text-label-md text-tertiary inline-block rounded-full px-3 py-1">
                Kenapa Sering Gagal Konsisten?
              </span>
              <h2 className="font-headline-md text-headline-md text-on-surface md:font-headline-lg md:text-headline-lg leading-snug">
                “Mencatat keuangan seharusnya tidak melelahkan.{" "}
                <span className="text-on-surface-variant font-normal">
                  Kami membantu Anda memantau arus kas dengan tenang, terstruktur, dan
                  otomatis.
                </span>
                ”
              </h2>
            </div>

            <div className="border-outline-variant/30 grid grid-cols-1 gap-6 border-t pt-4 sm:grid-cols-2">
              {problems.map((problem) => (
                <div key={problem.title} className="space-y-2">
                  <div className="font-title-md text-title-md text-on-surface flex items-center gap-2">
                    <Icon name={problem.icon} className="text-tertiary text-[20px]" />
                    <span>{problem.title}</span>
                  </div>
                  <p className="font-body-md text-body-md text-on-surface-variant leading-relaxed">
                    {problem.body}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:col-span-6">
            <div className="ambient-shadow border-outline-variant/50 bg-surface-container-low/60 flex min-h-[240px] flex-col justify-between rounded-2xl border p-7">
              <div className="space-y-2">
                <p className="font-body-md text-body-md text-on-surface-variant">
                  Rata-rata waktu pencatatan transaksi lewat chat Telegram
                </p>
              </div>
              <div className="pt-8">
                <p className="font-headline-lg text-on-surface text-[44px] leading-none font-extrabold tracking-tight">
                  3–5 Detik
                </p>
                <p className="font-label-md text-label-md text-primary mt-2 flex items-center gap-1">
                  <Icon name="bolt" className="text-[16px]" />
                  Tanpa buka aplikasi baru
                </p>
              </div>
            </div>

            <div className="ambient-shadow border-outline-variant/50 from-secondary-container/40 via-surface-container-lowest to-primary-container/15 flex min-h-[240px] flex-col justify-between rounded-2xl border bg-linear-to-br p-7">
              <div className="flex items-center justify-between">
                <span className="font-label-md text-label-md text-on-surface-variant">
                  Total Saldo
                </span>
                <span className="border-outline-variant/40 bg-surface-container-lowest font-caption text-caption text-primary rounded-full border px-2.5 py-0.5 font-semibold">
                  IDR
                </span>
              </div>
              <div className="my-4">
                <p className="font-headline-md text-on-surface text-[28px] font-bold tabular-nums">
                  Rp 4.250.000
                </p>
                <span className="bg-secondary-container/70 font-caption text-on-secondary-container mt-1 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold">
                  +15% lebih hemat bulan ini
                </span>
              </div>
              <div className="border-outline-variant/30 flex items-center justify-between border-t pt-3">
                <span className="font-caption text-caption text-on-surface-variant">
                  Kategori Teratas
                </span>
                <span className="border-outline-variant/40 bg-surface-container-lowest font-label-md text-label-md text-on-surface rounded-lg border px-2.5 py-1">
                  Makan &amp; Minum
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
