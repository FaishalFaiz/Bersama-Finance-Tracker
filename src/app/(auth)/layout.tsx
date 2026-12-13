import Link from "next/link";
import { Brand } from "@/components/ui/brand";
import { CopyrightYear } from "@/components/ui/copyright-year";
import { Icon } from "@/components/ui/icon";

const perks = [
  "Catat lewat chat Telegram, tanpa buka aplikasi",
  "Kategorisasi otomatis oleh AI",
  "Dasbor web yang tenang dan bebas iklan",
];

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh grid-cols-1 lg:grid-cols-2">
      {/* Brand panel */}
      <aside className="bg-primary text-on-primary relative hidden flex-col justify-between overflow-hidden p-10 lg:flex xl:p-14">
        <div className="bg-primary-container/30 pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full blur-3xl" />
        <div className="bg-secondary-container/20 pointer-events-none absolute -bottom-32 -left-20 h-80 w-80 rounded-full blur-3xl" />

        <div className="relative">
          <Brand inverted />
        </div>

        <div className="relative max-w-md space-y-8">
          <div className="space-y-4">
            <span className="border-on-primary/20 bg-on-primary/10 font-label-md text-label-md inline-flex items-center gap-2 rounded-full border px-3 py-1.5">
              <span className="bg-secondary-container h-2 w-2 animate-pulse rounded-full" />
              Asisten keuangan via Telegram
            </span>
            <h2 className="font-headline-lg text-headline-lg tracking-tight">
              Keuangan rapi, tanpa ribet mencatat.
            </h2>
            <p className="font-body-lg text-body-lg text-on-primary/80">
              Kirim chat atau foto struk ke bot Bersama. Sisanya kami urus — dari
              pencatatan sampai laporan bulanan.
            </p>
          </div>

          <div className="border-on-primary/15 bg-on-primary/5 space-y-3 rounded-2xl border p-5">
            <div className="chat-bubble-user bg-surface-container-lowest text-on-surface ml-auto w-fit px-3.5 py-2 text-xs font-medium">
              bensin 50rb
            </div>
            <div className="chat-bubble-assistant border-on-primary/10 bg-on-primary/10 text-on-primary w-fit border px-3.5 py-2 text-xs">
              <span className="text-secondary-container font-semibold">
                ✓ Tercatat Rp 50.000
              </span>
              <br />
              Kategori: Transportasi
            </div>
          </div>

          <ul className="space-y-3">
            {perks.map((perk) => (
              <li
                key={perk}
                className="font-body-md text-body-md flex items-start gap-2.5"
              >
                <Icon
                  name="check_circle"
                  filled
                  className="text-secondary-container mt-0.5 text-[18px]"
                />
                <span className="text-on-primary/90">{perk}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="font-caption text-caption text-on-primary/60 relative">
          © <CopyrightYear /> Bersama. Dibuat untuk ketenangan finansial Anda.
        </p>
      </aside>

      {/* Form panel */}
      <main className="bg-surface relative flex flex-col">
        <div className="flex items-center justify-between px-6 py-5 lg:px-10">
          <Brand className="lg:hidden" />
          <Link
            href="/"
            className="font-label-lg text-label-lg text-on-surface-variant hover:bg-surface-container-low hover:text-primary ml-auto inline-flex items-center gap-1.5 rounded-lg px-3 py-2 transition-colors"
          >
            <Icon name="arrow_back" className="text-[18px]" />
            <span>Beranda</span>
          </Link>
        </div>

        <div className="flex flex-1 items-center justify-center px-6 pb-12 lg:px-10">
          <div className="w-full max-w-md">{children}</div>
        </div>
      </main>
    </div>
  );
}
