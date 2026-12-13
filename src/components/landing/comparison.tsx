import { Icon } from "@/components/ui/icon";

const rows = [
  {
    feature: "Waktu pencatatan",
    bersama: "3–5 detik lewat chat",
    app: "30–60 detik (buka app & isi form)",
    sheet: "2–5 menit (buka laptop & ketik)",
  },
  {
    feature: "Kemudahan akses",
    bersama: "Langsung di Telegram",
    app: "Harus instal & buka app baru",
    sheet: "Kurang nyaman di layar HP",
  },
  {
    feature: "Kategorisasi otomatis",
    bersama: "Otomatis oleh AI",
    app: "Pilih kategori manual",
    sheet: "Ketik & rumus manual",
  },
  {
    feature: "Baca struk belanja",
    bersama: "Otomatis dari foto struk",
    app: "Umumnya berbayar / tidak ada",
    sheet: "Tidak tersedia",
  },
];

export function ComparisonSection() {
  return (
    <section
      id="perbandingan"
      className="border-outline-variant/30 bg-surface-container-low/50 border-t py-16 md:py-24"
    >
      <div className="mx-auto max-w-5xl px-6 md:px-8">
        <div className="mx-auto mb-12 max-w-2xl space-y-3 text-center">
          <h2 className="font-headline-md text-headline-md text-on-surface">
            Perbandingan Cara Mencatat Keuangan
          </h2>
          <p className="font-body-lg text-body-lg text-on-surface-variant">
            Lihat bagaimana Bersama membuat pencatatan harian jauh lebih praktis dibanding
            cara lama.
          </p>
        </div>

        <div className="ambient-shadow border-outline-variant/50 bg-surface-container-lowest overflow-hidden rounded-xl border">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-outline-variant/40 bg-surface-container-low/60 border-b">
                  <th className="font-title-md text-title-md text-on-surface px-6 py-4">
                    Fitur &amp; Pengalaman
                  </th>
                  <th className="bg-secondary-container/25 font-title-md text-title-md text-primary px-6 py-4">
                    <div className="flex items-center gap-2">
                      <Icon name="check_circle" filled className="text-[20px]" />
                      <span>Bersama (via Telegram)</span>
                    </div>
                  </th>
                  <th className="font-title-md text-title-md text-on-surface-variant px-6 py-4">
                    Aplikasi Finance Biasa
                  </th>
                  <th className="font-title-md text-title-md text-on-surface-variant px-6 py-4">
                    Spreadsheet Manual
                  </th>
                </tr>
              </thead>
              <tbody className="divide-outline-variant/30 divide-y">
                {rows.map((row) => (
                  <tr key={row.feature}>
                    <td className="font-label-lg text-label-lg text-on-surface px-6 py-4">
                      {row.feature}
                    </td>
                    <td className="bg-secondary-container/15 font-body-md text-body-md text-primary px-6 py-4 font-semibold">
                      {row.bersama}
                    </td>
                    <td className="font-body-md text-body-md text-on-surface-variant px-6 py-4">
                      {row.app}
                    </td>
                    <td className="font-body-md text-body-md text-on-surface-variant px-6 py-4">
                      {row.sheet}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}
