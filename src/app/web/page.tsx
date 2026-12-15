import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createHash } from "node:crypto";
import { CopyCode } from "@/components/telegram/copy-code";
import { Brand } from "@/components/ui/brand";
import { Icon } from "@/components/ui/icon";
import { createAdminClient } from "@/lib/supabase/admin";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Hubungkan Telegram",
  description: "Tautkan akun Telegram Anda ke dasbor web Bersama.",
};

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const CODE_LENGTH = 8;
const CODE_PATTERN = /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{8}$/;
const CODE_TTL_MINUTES = 15;

async function generateLinkCode(userId: string): Promise<string> {
  let code = "";
  for (let i = 0; i < CODE_LENGTH; i += 1) {
    code += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  }

  const codeHash = createHash("sha256").update(code).digest("hex");
  const expiresAt = new Date(Date.now() + CODE_TTL_MINUTES * 60_000).toISOString();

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

const STEPS = [
  {
    title: "Buat kode tautan",
    body: "Klik tombol di bawah. Kode ini dibuat di web, bukan lewat chat.",
    icon: "key",
  },
  {
    title: "Buka bot di Telegram",
    body: "Ketuk tombol Buka Telegram — bot langsung terbuka dengan kode terisi.",
    icon: "send",
  },
  {
    title: "Kirim /start",
    body: "Tekan kirim di Telegram. Akun langsung terhubung dan siap mencatat.",
    icon: "check_circle",
  },
] as const;

function PageHeader() {
  return (
    <header className="border-outline-variant/30 bg-surface-container-lowest/80 sticky top-0 z-10 border-b backdrop-blur">
      <div className="mx-auto flex w-full max-w-3xl items-center justify-between px-4 py-3 sm:px-6">
        <Brand href="/dashboard" />
        <Link
          href="/pengaturan"
          className="font-label-md text-label-md text-on-surface-variant hover:text-primary inline-flex items-center gap-1.5 transition-colors"
        >
          <Icon name="arrow_back" className="text-[18px]" />
          <span>Kembali</span>
        </Link>
      </div>
    </header>
  );
}

function BackFooter() {
  return (
    <div className="mt-8 flex justify-center">
      <Link
        href="/pengaturan"
        className="font-label-md text-label-md text-on-surface-variant hover:text-primary inline-flex items-center gap-1.5 transition-colors"
      >
        <Icon name="arrow_back" className="text-[18px]" />
        <span>Kembali ke Pengaturan</span>
      </Link>
    </div>
  );
}

function StepList() {
  return (
    <ol className="mt-5 space-y-3">
      {STEPS.map((step, index) => (
        <li
          key={step.title}
          className="bg-surface-container-low flex items-start gap-3 rounded-xl p-3.5"
        >
          <span className="bg-surface-container-lowest text-primary border-outline-variant/40 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border">
            <Icon name={step.icon} filled className="text-[20px]" />
          </span>
          <div>
            <p className="font-label-lg text-label-lg text-on-surface font-semibold">
              {index + 1}. {step.title}
            </p>
            <p className="font-caption text-caption text-on-surface-variant mt-0.5">
              {step.body}
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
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
  const codeFromUrl =
    typeof params.code === "string" && CODE_PATTERN.test(params.code.trim())
      ? params.code.trim()
      : null;

  let linkedIdentity:
    | { provider: string; external_id: string; username: string | null }
    | null = null;

  try {
    linkedIdentity = await checkLinkStatus(user.id);
  } catch {
    // Ignore, just show the linking flow.
  }

  let linkCode: string | null = linkedIdentity ? null : codeFromUrl;

  if (!linkedIdentity && !linkCode && shouldGenerate) {
    try {
      linkCode = await generateLinkCode(user.id);
    } catch {
      linkCode = null;
    }
    // Keep the code in the URL so refreshing does not create a new one.
    if (linkCode) {
      redirect(`/web?code=${linkCode}`);
    }
  }

  const botUsername = process.env.TELEGRAM_BOT_USERNAME ?? "BersamaFinanceBot";
  const deepLink = linkCode ? `https://t.me/${botUsername}?start=${linkCode}` : null;

  return (
    <div className="bg-surface min-h-dvh">
      <PageHeader />

      <main className="mx-auto w-full max-w-xl px-4 py-8 sm:px-6 sm:py-10">
        <div className="mb-6 text-center">
          <span className="bg-primary-fixed/50 text-primary mx-auto flex h-14 w-14 items-center justify-center rounded-2xl">
            <Icon name="send" filled className="text-[28px]" />
          </span>
          <h1 className="font-headline-md text-headline-md text-on-surface mt-4 tracking-tight">
            Hubungkan Telegram
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant mx-auto mt-2 max-w-md">
            Catat transaksi dengan mengirim pesan ke bot. Semua yang kamu simpan
            langsung muncul di dasbor ini.
          </p>
        </div>

        {linkedIdentity && (
          <section className="ambient-shadow border-outline-variant/50 bg-surface-container-lowest rounded-2xl border p-6 text-center">
            <span className="bg-primary-fixed/50 text-primary mx-auto flex h-12 w-12 items-center justify-center rounded-full">
              <Icon name="check_circle" filled className="text-[26px]" />
            </span>
            <h2 className="font-headline-sm text-headline-sm text-on-surface mt-3">
              Sudah terhubung
            </h2>
            <p className="font-body-md text-body-md text-on-surface-variant mt-1">
              Akun Telegram{" "}
              <span className="text-on-surface font-semibold">
                @{linkedIdentity.username ?? linkedIdentity.external_id}
              </span>{" "}
              sudah tertaut ke akun ini.
            </p>

            <a
              href={`https://t.me/${botUsername}`}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-primary-container font-label-lg text-label-lg text-on-primary hover:bg-primary mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 font-semibold transition-colors"
            >
              <Icon name="open_in_new" className="text-[18px]" />
              <span>Buka Bot Telegram</span>
            </a>

            <p className="font-caption text-caption text-on-surface-variant mt-4">
              Mau pindah akun? Kirim <code className="font-semibold">/putus</code> di
              bot, lalu buat kode baru di{" "}
              <Link href="/pengaturan" className="text-primary font-semibold hover:underline">
                Pengaturan
              </Link>
              .
            </p>
          </section>
        )}

        {!linkedIdentity && linkCode && (
          <section className="ambient-shadow border-outline-variant/50 bg-surface-container-lowest rounded-2xl border p-6">
            <div className="border-primary-fixed/60 bg-primary-fixed/25 rounded-2xl border p-5 text-center">
              <p className="font-label-md text-label-md text-on-primary-fixed-variant tracking-[0.18em] uppercase">
                Kode tautan kamu
              </p>
              <p className="text-on-surface mt-2 font-mono text-3xl font-bold tracking-[0.3em] tabular-nums select-all">
                {linkCode}
              </p>
              <CopyCode
                code={linkCode}
                label="Salin kode"
                className="bg-surface-container-lowest mx-auto mt-4 h-10 w-full max-w-xs justify-center"
              />
              <p className="font-caption text-caption text-on-primary-fixed-variant mt-3">
                Berlaku {CODE_TTL_MINUTES} menit · hanya bisa dipakai sekali
              </p>
            </div>

            <a
              href={deepLink ?? "#"}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-primary-container font-label-lg text-label-lg text-on-primary hover:bg-primary mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 font-semibold transition-colors"
            >
              <Icon name="send" filled className="text-[18px]" />
              <span>Buka Telegram &amp; Kirim Kode</span>
            </a>
            <p className="font-caption text-caption text-on-surface-variant mt-2 text-center">
              Atau kirim manual:{" "}
              <code className="bg-surface-container-low text-on-surface rounded px-1.5 py-0.5 font-semibold">
                /start {linkCode}
              </code>{" "}
              ke @{botUsername}
            </p>

            <form action="/web?generate=1" method="get" className="mt-4">
              <button
                type="submit"
                className="border-outline-variant/60 text-on-surface hover:bg-surface-container-low font-label-lg text-label-lg inline-flex w-full items-center justify-center gap-2 rounded-xl border bg-transparent px-4 py-2.5 font-medium transition-colors"
              >
                <Icon name="refresh" className="text-[18px]" />
                <span>Buat kode baru</span>
              </button>
            </form>

            <p className="font-caption text-caption text-on-surface-variant mt-5 border-t border-outline-variant/30 pt-4">
              Chat Telegram ini masih terhubung ke akun lain? Kirim{" "}
              <code className="font-semibold">/putus</code> di bot, lalu buat kode
              baru di sini.
            </p>
          </section>
        )}

        {!linkedIdentity && !linkCode && (
          <section className="ambient-shadow border-outline-variant/50 bg-surface-container-lowest rounded-2xl border p-6">
            <h2 className="font-headline-sm text-headline-sm text-on-surface">
              Tiga langkah, selesai
            </h2>
            <p className="font-body-md text-body-md text-on-surface-variant mt-1">
              Sekali hubungkan, kamu bisa mencatat transaksi lewat chat kapan saja.
            </p>

            <StepList />

            <form action="/web?generate=1" method="get" className="mt-5">
              <button
                type="submit"
                className="bg-primary-container font-label-lg text-label-lg text-on-primary hover:bg-primary inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 font-semibold transition-colors active:scale-[0.99]"
              >
                <Icon name="key" filled className="text-[18px]" />
                <span>Buat Kode Tautan</span>
              </button>
            </form>

            <p className="font-caption text-caption text-on-surface-variant mt-3 text-center">
              Aman: kode selalu dibuat dari web, tidak pernah dikirim lewat chat.
            </p>
          </section>
        )}

        <BackFooter />
      </main>
    </div>
  );
}

export default function WebLinkPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  return (
    <Suspense fallback={<div className="bg-surface min-h-dvh" />}>
      <WebLinkContent searchParams={searchParams} />
    </Suspense>
  );
}
