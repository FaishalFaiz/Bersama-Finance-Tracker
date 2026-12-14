import type { Metadata } from "next";
import Link from "next/link";
import { Brand } from "@/components/ui/brand";
import { Icon } from "@/components/ui/icon";

export const metadata: Metadata = {
  title: "Kebijakan Privasi",
  description:
    "Bagaimana Bersama menyimpan, memproses, dan menghapus data keuangan Anda.",
};

const SECTIONS = [
  {
    icon: "inventory_2",
    title: "Data yang kami simpan",
    body: [
      "Akun: nama panggilan, email, dan waktu persetujuan saat mendaftar.",
      "Keuangan: kategori, dompet, transaksi, anggaran, dan aturan merchant yang Anda buat.",
      "Kanal: ID Telegram/WhatsApp dan username yang Anda tautkan, agar pesan Anda tahu harus masuk ke akun mana.",
      "Penghitung pemakaian AI harian (tanpa isi pesan).",
    ],
  },
  {
    icon: "photo_camera",
    title: "Foto struk",
    body: [
      "Foto yang Anda kirim ke bot hanya diproses di memori server selama permintaan berlangsung, lalu dibuang.",
      "Kami tidak menyimpan gambar struk di database, storage, maupun log.",
      "Yang disimpan hanya hasil bacanya: nominal, tanggal, nama toko, dan kategori.",
    ],
  },
  {
    icon: "auto_awesome",
    title: "Pemrosesan AI",
    body: [
      "Teks transaksi dan foto struk dikirim ke Google Gemini hanya untuk membaca nominal dan memilih kategori.",
      "Kuota AI dibatasi per pengguna per hari; transaksi teks yang jelas dicatat tanpa AI.",
      "Hasil AI selalu divalidasi dan bisa Anda koreksi lewat tombol Kategori/Tipe sebelum disimpan.",
    ],
  },
  {
    icon: "shield",
    title: "Keamanan & isolasi data",
    body: [
      "Setiap tabel dilindungi Row Level Security Supabase — akun lain tidak bisa membaca data Anda.",
      "Kunci service role hanya dipakai di server (webhook bot), tidak pernah dikirim ke browser.",
      "Kode tautan Telegram dibuat dari dasbor web, berlaku 15 menit, sekali pakai, dan disimpan sebagai hash.",
    ],
  },
  {
    icon: "download",
    title: "Hak Anda",
    body: [
      "Ekspor: unduh seluruh data Anda dalam format JSON dari Pengaturan → Data & Privasi.",
      "Hapus: hapus akun beserta seluruh kategori, dompet, transaksi, dan anggaran secara permanen.",
      "Putus kanal: lepaskan Telegram kapan saja lewat /putus atau tombol Putuskan Telegram.",
    ],
  },
  {
    icon: "timer",
    title: "Berapa lama data disimpan",
    body: [
      "Data disimpan selama akun Anda aktif.",
      "Saat akun dihapus, semua baris milik Anda ikut terhapus (cascade) dan tidak bisa dipulihkan.",
      "ID update webhook Telegram disimpan singkat hanya untuk mencegah pencatatan ganda.",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <div className="bg-surface min-h-dvh">
      <header className="border-outline-variant/30 bg-surface-container-lowest/80 sticky top-0 z-10 border-b backdrop-blur">
        <div className="mx-auto flex w-full max-w-3xl items-center justify-between px-4 py-3 sm:px-6">
          <Brand />
          <Link
            href="/"
            className="font-label-md text-label-md text-on-surface-variant hover:text-primary inline-flex items-center gap-1.5 transition-colors"
          >
            <Icon name="arrow_back" className="text-[18px]" />
            <span>Kembali</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
        <div className="space-y-2">
          <h1 className="font-headline-lg text-headline-lg text-on-surface tracking-tight">
            Kebijakan Privasi
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant">
            Versi ringkas dan jujur: apa yang kami simpan, apa yang tidak, dan
            cara menghapusnya.
          </p>
          <p className="font-caption text-caption text-on-surface-variant">
            Terakhir diperbarui: 14 Desember 2026
          </p>
        </div>

        <div className="mt-8 space-y-4">
          {SECTIONS.map((section) => (
            <section
              key={section.title}
              className="ambient-shadow border-outline-variant/50 bg-surface-container-lowest rounded-xl border p-6"
            >
              <div className="mb-3 flex items-center gap-3">
                <span className="bg-primary-fixed/50 text-primary flex h-9 w-9 items-center justify-center rounded-xl">
                  <Icon name={section.icon} className="text-[20px]" />
                </span>
                <h2 className="font-title-md text-title-md text-on-surface">
                  {section.title}
                </h2>
              </div>
              <ul className="space-y-2">
                {section.body.map((line) => (
                  <li
                    key={line}
                    className="font-body-md text-body-md text-on-surface-variant flex gap-2"
                  >
                    <span className="text-primary-container mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-current" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <div className="bg-surface-container-low mt-6 rounded-xl p-6">
          <h2 className="font-title-md text-title-md text-on-surface">
            Pertanyaan?
          </h2>
          <p className="font-body-md text-body-md text-on-surface-variant mt-1">
            Buka halaman{" "}
            <Link href="/bantuan" className="text-primary font-semibold hover:underline">
              Bantuan
            </Link>{" "}
            atau lihat{" "}
            <Link href="/web" className="text-primary font-semibold hover:underline">
              cara menghubungkan Telegram
            </Link>
            . Ekspor dan hapus akun tersedia di{" "}
            <Link
              href="/pengaturan"
              className="text-primary font-semibold hover:underline"
            >
              Pengaturan
            </Link>
            .
          </p>
        </div>
      </main>
    </div>
  );
}
