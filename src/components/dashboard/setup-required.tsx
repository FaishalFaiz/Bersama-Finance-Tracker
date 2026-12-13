import { Icon } from "@/components/ui/icon";

const STEPS = [
  "Buka project Supabase Anda, lalu masuk ke menu SQL Editor.",
  "Salin seluruh isi supabase/schema.sql dan klik Run.",
  "Kembali ke halaman ini dan muat ulang (F5).",
];

export function SetupRequired() {
  return (
    <div className="mx-auto max-w-2xl">
      <div className="ambient-shadow border-outline-variant/50 bg-surface-container-lowest rounded-2xl border p-6 sm:p-8">
        <div className="bg-tertiary-fixed/60 text-tertiary mb-5 flex h-12 w-12 items-center justify-center rounded-xl">
          <Icon name="database" className="text-[26px]" />
        </div>
        <h1 className="font-headline-sm text-headline-sm text-on-surface">
          Database belum disiapkan
        </h1>
        <p className="font-body-md text-body-md text-on-surface-variant mt-2">
          Akun Anda berhasil dibuat, tetapi tabel Bersama belum ada di project Supabase.
          Jalankan skema sekali saja, lalu dasbor akan terisi otomatis.
        </p>

        <ol className="mt-6 space-y-3">
          {STEPS.map((step, index) => (
            <li key={step} className="flex items-start gap-3">
              <span className="bg-primary-container font-label-md text-label-md text-on-primary mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-semibold">
                {index + 1}
              </span>
              <span className="font-body-md text-body-md text-on-surface">{step}</span>
            </li>
          ))}
        </ol>

        <div className="border-outline-variant/50 bg-surface-container-low mt-6 rounded-xl border p-4">
          <p className="font-caption text-caption text-on-surface-variant">
            File tersebut membuat 10 tabel, index, RLS policy, trigger profil otomatis,
            dan 11 kategori default. Aman dijalankan pada project baru.
          </p>
        </div>
      </div>
    </div>
  );
}
