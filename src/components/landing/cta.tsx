import Link from "next/link";
import { Icon } from "@/components/ui/icon";

interface CtaSectionProps {
  telegramUrl: string;
}

export function CtaSection({ telegramUrl }: CtaSectionProps) {
  return (
    <section id="mulai" className="bg-background py-16 md:py-24">
      <div className="mx-auto max-w-4xl px-6 md:px-8">
        <div className="ambient-shadow border-outline-variant/50 bg-surface-container-lowest space-y-6 rounded-2xl border p-8 text-center md:p-14">
          <div className="bg-primary-container/15 text-primary mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl">
            <Icon name="send" className="text-[28px]" />
          </div>
          <h2 className="font-headline-md text-headline-md text-on-surface md:font-headline-lg md:text-headline-lg tracking-tight">
            Siap Mencatat Keuangan Tanpa Stres?
          </h2>
          <p className="font-body-lg text-body-lg text-on-surface-variant mx-auto max-w-xl">
            Mulai sekarang secara gratis. Cukup sapa Bot Telegram Bersama dan rasakan
            tenangnya melihat keuangan Anda tertata rapi setiap hari.
          </p>
          <div className="flex flex-col items-center justify-center gap-4 pt-2 sm:flex-row">
            <a
              href={telegramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="ambient-shadow bg-primary-container font-label-lg text-label-lg text-on-primary hover:bg-primary inline-flex w-full items-center justify-center gap-2 rounded-xl px-8 py-4 font-semibold transition-all duration-200 active:scale-95 sm:w-auto"
            >
              <Icon name="send" className="text-[20px]" />
              <span>Mulai Gratis di Telegram</span>
            </a>
            <Link
              href="/register"
              className="border-outline-variant/60 bg-surface-container-lowest font-label-lg text-label-lg text-on-surface hover:bg-surface-container-low inline-flex w-full items-center justify-center gap-2 rounded-xl border px-6 py-4 shadow-sm transition-all duration-200 sm:w-auto"
            >
              <span>Buat Akun Web</span>
            </Link>
          </div>
          <p className="font-caption text-caption text-on-surface-variant">
            Gratis untuk penggunaan pribadi • Tidak perlu kartu kredit
          </p>
        </div>
      </div>
    </section>
  );
}
