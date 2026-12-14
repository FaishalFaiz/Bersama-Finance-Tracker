import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createHash } from "node:crypto";
import { CopyCode } from "@/components/telegram/copy-code";
import { Icon } from "@/components/ui/icon";
import { createAdminClient } from "@/lib/supabase/admin";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Hubungkan Telegram",
  description: "Tautkan akun Telegram Anda ke dasbor web Bersama.",
};

async function generateLinkCode(userId: string): Promise<string> {
  const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const CODE_LENGTH = 8;
  let code = "";
  for (let i = 0; i < CODE_LENGTH; i += 1) {
    code += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
  }

  const codeHash = createHash("sha256").update(code).digest("hex");
  const expiresAt = new Date(Date.now() + 15 * 60_000).toISOString();

  const admin = createAdminClient();
  const { error } = await admin.from("link_codes").insert({
    user_id: userId,
    code_hash: codeHash,
    expires_at: expiresAt,
  });

  if (error) throw error;
  return code;
}

async function checkLinkStatus(userId: string) {
  const admin = createAdminClient();
  const { data } = await admin
    .from("identities")
    .select("provider, external_id, username")
    .eq("user_id", userId)
    .eq("provider", "telegram")
    .maybeSingle();

  return data;
}

async function WebLinkContent({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login?next=/web");
  }

  const params = await searchParams;
  const shouldGenerate = params.generate === "1";

  let linkCode: string | null = null;
  let linkedIdentity:
    | { provider: string; external_id: string; username: string | null }
    | null = null;

  try {
    linkedIdentity = await checkLinkStatus(user.id);
  } catch {
    // Ignore, just show form
  }

  if (shouldGenerate && !linkedIdentity) {
    try {
      linkCode = await generateLinkCode(user.id);
    } catch {
      linkCode = null;
    }
  }

  const botUsername =
    process.env.TELEGRAM_BOT_USERNAME ?? "BersamaFinanceBot";
  const deepLink = linkCode
    ? `https://t.me/${botUsername}?start=${linkCode}`
    : null;

  return (
    <div className="bg-surface min-h-dvh py-8">
      <div className="mx-auto max-w-2xl px-4 sm:px-6 lg:px-8">
        <div className="ambient-shadow border-outline-variant/50 bg-surface-container-lowest rounded-2xl border p-8">
          <div className="mb-6">
            <h1 className="font-headline-md text-headline-md text-on-surface">
              Hubungkan Akun Telegram
            </h1>
            <p className="font-body-md text-body-md text-on-surface-variant mt-2">
              Gunakan kode di bawah untuk menautkan akun Telegram Anda ke dasbor
              web Bersama. Setelah terhubung, kirim transaksi lewat Telegram akan
              muncul otomatis di sini.
            </p>
          </div>

          {linkedIdentity && (
            <div className="bg-primary-fixed/50 text-on-primary-fixed-variant border-primary-fixed/40 mb-6 flex items-start gap-3 rounded-xl border p-4">
              <Icon name="check_circle" className="text-[24px]" />
              <div>
                <p className="font-label-lg text-label-md text-on-primary-fixed-variant font-medium">
                  Sudah Terhubung
                </p>
                <p className="font-caption text-caption text-on-primary-fixed-variant">
                  Telegram:@{linkedIdentity.username ?? linkedIdentity.external_id}{" "}
                  sudah ditautkan ke akun ini.
                </p>
                <p className="font-caption text-caption text-on-primary-fixed-variant mt-2">
                  Ingin pindah akun?{" "}
                  <Link href="/pengaturan" className="font-semibold underline">
                    Putuskan dari Pengaturan
                  </Link>{" "}
                  atau kirim <code>/putus</code> di bot, lalu tautkan ulang.
                </p>
              </div>
            </div>
          )}

          {!linkedIdentity && (
            <>
              <form action="/web?generate=1" method="get" className="space-y-4">
                <button
                  type="submit"
                  className="bg-primary-container font-label-lg text-label-lg text-on-primary hover:bg-primary inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 font-semibold transition-colors"
                >
                  <Icon name="link" className="text-[18px]" />
                  <span>Buat Kode Tautan Baru</span>
                </button>
              </form>

              {linkCode && (
                <div className="bg-surface-container-low border-outline-variant/40 mt-4 rounded-xl border p-4">
                  <p className="font-caption text-caption text-on-surface-variant mb-3">
                    Kode Anda:
                  </p>
                  <div className="mb-3 flex items-center gap-2">
                    <span className="bg-surface-container-lowest border-outline-variant/40 font-label-md text-label-md text-on-surface flex-1 rounded-lg border px-3 py-2 break-all select-all">
                      {linkCode}
                    </span>
                    <CopyCode code={linkCode} />
                  </div>
                  <p className="font-caption text-caption text-on-surface-variant mb-3">
                    Berlaku 15 menit. Satu kode hanya dapat digunakan sekali.
                  </p>
                  <div className="bg-primary-container text-on-primary rounded-lg p-3">
                    <p className="font-label-md text-label-md text-on-primary font-medium">
                      Langkah berikutnya:
                    </p>
                    <p className="font-body-md text-body-md text-on-primary mt-1">
                      Buka Telegram, cari bot{" "}
                      <span className="font-medium">@{botUsername}</span>, lalu
                      kirim:
                    </p>
                    <code className="bg-surface-container-lowest text-on-primary font-label-md text-label-md mt-2 block rounded px-2 py-1">
                      /start {linkCode}
                    </code>
                    <p className="font-caption text-caption text-on-primary mt-2">
                      Atau buka tautan ini:
                    </p>
                    <a
                      href={deepLink ?? ""}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-label-md text-label-md text-on-primary underline break-all"
                    >
                      {deepLink ?? ""}
                    </a>
                  </div>
                  <p className="font-caption text-caption text-on-surface-variant mt-3">
                    Chat Telegram ini masih terhubung ke akun lain? Kirim{" "}
                    <code className="bg-surface-container-lowest font-label-md text-label-md rounded px-1.5 py-0.5">
                      /putus
                    </code>{" "}
                    di bot, lalu kirim ulang{" "}
                    <code className="bg-surface-container-lowest font-label-md text-label-md rounded px-1.5 py-0.5">
                      /start KODE
                    </code>{" "}
                    dengan kode di atas.
                  </p>
                </div>
              )}
            </>
          )}
        </div>

        {!linkedIdentity && !linkCode && (
          <p className="mt-6 font-caption text-caption text-on-surface-variant text-center">
            Klik tombol di atas untuk membuat kode tautan, lalu gunakan kode
            tersebut di bot Telegram.
          </p>
        )}
      </div>
    </div>
  );
}

export default function WebLinkPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  return (
    <Suspense fallback={<div>Memuat...</div>}>
      <WebLinkContent searchParams={searchParams} />
    </Suspense>
  );
}
