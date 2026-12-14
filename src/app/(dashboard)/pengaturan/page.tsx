import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Icon } from "@/components/ui/icon";
import { SetupRequired } from "@/components/dashboard/setup-required";
import { DeleteAccountButton } from "@/components/pengaturan/delete-account-button";
import { TelegramDisconnect } from "@/components/pengaturan/telegram-disconnect";
import { requireUser } from "@/lib/auth";
import { isSchemaMissing } from "@/lib/supabase/errors";
import { getProfile, getTelegramIdentity } from "@/lib/supabase/queries";
import { formatDateLong } from "@/lib/utils/format";
import type { Identity, Profile } from "@/types/database";

export const metadata: Metadata = {
  title: "Pengaturan",
  description: "Kelola akun dan koneksi Telegram Anda di Bersama.",
};

function SettingsSkeleton() {
  return (
    <div className="space-y-6">
      <div className="bg-surface-container h-10 w-56 animate-pulse rounded-lg" />
      <div className="bg-surface-container-low h-40 animate-pulse rounded-xl" />
      <div className="bg-surface-container-low h-40 animate-pulse rounded-xl" />
    </div>
  );
}

async function SettingsContent() {
  const user = await requireUser();

  let profile: Profile | null;
  let identity: Identity | null;
  try {
    [profile, identity] = await Promise.all([
      getProfile(user.id),
      getTelegramIdentity(user.id),
    ]);
  } catch (error) {
    if (isSchemaMissing(error as { code?: string; message?: string })) {
      return <SetupRequired />;
    }
    throw error;
  }

  const name =
    profile?.display_name ?? user.email?.split("@")[0] ?? "Sahabat";
  const email = profile?.email ?? user.email ?? "—";
  const botHandle = process.env.TELEGRAM_BOT_USERNAME ?? "BersamaFinanceBot";
  const telegramUrl = `https://t.me/${botHandle}`;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-headline-md text-headline-md text-on-surface">
          Pengaturan
        </h1>
        <p className="font-caption text-caption text-on-surface-variant">
          Kelola akun dan koneksi kanal pencatatan Anda.
        </p>
      </div>

      {/* Profil */}
      <section className="ambient-shadow border-outline-variant/50 bg-surface-container-lowest rounded-xl border p-6">
        <div className="mb-5 flex items-center gap-3">
          <span className="bg-primary-fixed/50 text-primary flex h-10 w-10 items-center justify-center rounded-xl">
            <Icon name="person" filled className="text-[22px]" />
          </span>
          <div>
            <h2 className="font-title-md text-title-md text-on-surface">
              Profil Akun
            </h2>
            <p className="font-caption text-caption text-on-surface-variant">
              Informasi akun yang Anda gunakan untuk masuk.
            </p>
          </div>
        </div>

        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="bg-surface-container-low rounded-lg p-4">
            <dt className="font-caption text-caption text-on-surface-variant">
              Nama panggilan
            </dt>
            <dd className="font-label-lg text-label-lg text-on-surface mt-1">
              {name}
            </dd>
          </div>
          <div className="bg-surface-container-low rounded-lg p-4">
            <dt className="font-caption text-caption text-on-surface-variant">
              Email
            </dt>
            <dd className="font-label-lg text-label-lg text-on-surface mt-1 break-all">
              {email}
            </dd>
          </div>
          {profile?.created_at && (
            <div className="bg-surface-container-low rounded-lg p-4">
              <dt className="font-caption text-caption text-on-surface-variant">
                Bergabung sejak
              </dt>
              <dd className="font-label-lg text-label-lg text-on-surface mt-1 tabular-nums">
                {formatDateLong(new Date(profile.created_at))}
              </dd>
            </div>
          )}
        </dl>
      </section>

      {/* Koneksi Telegram */}
      <section className="ambient-shadow border-outline-variant/50 bg-surface-container-lowest rounded-xl border p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="bg-primary-fixed/50 text-primary flex h-10 w-10 items-center justify-center rounded-xl">
              <Icon name="send" filled className="text-[22px]" />
            </span>
            <div>
              <h2 className="font-title-md text-title-md text-on-surface">
                Hubungkan Telegram
              </h2>
              <p className="font-caption text-caption text-on-surface-variant">
                Catat transaksi cukup dengan mengirim pesan ke bot.
              </p>
            </div>
          </div>

          {identity ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-fixed/50 px-2.5 py-1 font-label-md text-label-md text-on-primary-fixed-variant">
              <span className="bg-primary-container h-1.5 w-1.5 rounded-full" />
              Terhubung
            </span>
          ) : (
            <span className="bg-tertiary-fixed/60 font-label-md text-label-md text-tertiary inline-flex items-center gap-1.5 rounded-full px-2.5 py-1">
              <span className="bg-tertiary h-1.5 w-1.5 rounded-full" />
              Belum terhubung
            </span>
          )}
        </div>

        {identity ? (
          <div className="space-y-4">
            <div className="bg-primary-fixed/30 border-primary-fixed/40 rounded-lg border p-4">
              <p className="font-label-md text-label-md text-on-primary-fixed-variant">
                Telegram:{" "}
                <span className="font-semibold">
                  @{identity.username ?? identity.external_id}
                </span>
              </p>
              <p className="font-caption text-caption text-on-primary-fixed-variant mt-1">
                Setiap transaksi yang Anda simpan dari Telegram otomatis muncul
                di dasbor ini.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <a
                href={telegramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-primary-container font-label-lg text-label-lg text-on-primary hover:bg-primary inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 font-semibold transition-colors"
              >
                <Icon name="open_in_new" className="text-[18px]" />
                <span>Buka Telegram</span>
              </a>
              <TelegramDisconnect />
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <ol className="font-body-md text-body-md text-on-surface-variant list-decimal space-y-2 pl-5">
              <li>Buat kode tautan di halaman Hubungkan Telegram.</li>
              <li>
                Buka bot{" "}
                <span className="text-on-surface font-semibold">
                  @{botHandle}
                </span>{" "}
                di Telegram.
              </li>
              <li>
                Kirim{" "}
                <code className="bg-surface-container-low text-on-surface rounded px-1.5 py-0.5 font-label-md text-label-md">
                  /start KODE
                </code>{" "}
                atau klik tautan otomatis yang disediakan.
              </li>
            </ol>
            <Link
              href="/web?generate=1"
              className="bg-primary-container font-label-lg text-label-lg text-on-primary hover:bg-primary inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 font-semibold transition-colors"
            >
              <Icon name="link" className="text-[18px]" />
              <span>Buat Kode Tautan</span>
            </Link>
            <p className="font-caption text-caption text-on-surface-variant">
              Kode berlaku 15 menit dan hanya bisa dipakai sekali. Kode tidak
              pernah dikirim lewat chat — selalu dibuat dari dasbor web agar akun
              Anda aman.
            </p>
          </div>
        )}
      </section>

      {/* Data & Privasi */}
      <section className="ambient-shadow border-outline-variant/50 bg-surface-container-lowest rounded-xl border p-6">
        <div className="mb-5 flex items-center gap-3">
          <span className="bg-primary-fixed/50 text-primary flex h-10 w-10 items-center justify-center rounded-xl">
            <Icon name="shield" filled className="text-[22px]" />
          </span>
          <div>
            <h2 className="font-title-md text-title-md text-on-surface">
              Data & Privasi
            </h2>
            <p className="font-caption text-caption text-on-surface-variant">
              Unduh atau hapus seluruh data akun Anda.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href="/api/export"
            download
            className="border-outline-variant/60 bg-surface-container-lowest font-label-lg text-label-lg text-on-surface hover:bg-surface-container-low inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 font-semibold transition-colors"
          >
            <Icon name="download" className="text-[18px]" />
            <span>Unduh Data (JSON)</span>
          </a>
          <DeleteAccountButton />
        </div>

        <p className="font-caption text-caption text-on-surface-variant mt-4">
          Ekspor berisi profil, kategori, dompet, transaksi, anggaran, dan
          tautan kanal Anda. Foto struk tidak pernah disimpan.{" "}
          <Link href="/privasi" className="text-primary font-semibold hover:underline">
            Baca kebijakan privasi
          </Link>
          .
        </p>
      </section>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<SettingsSkeleton />}>
      <SettingsContent />
    </Suspense>
  );
}
