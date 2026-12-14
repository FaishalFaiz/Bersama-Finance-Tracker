import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/ui/icon";

export const metadata: Metadata = {
  title: "Bantuan",
  description: "Panduan penggunaan Bersama: pendaftaran, koneksi Telegram, dan pencatatan.",
};

const FAQ = [
  {
    question: "Kenapa saya harus mendaftar di web, bukan langsung di Telegram?",
    answer:
      "Akun Bersama dibuat di web (email + password) supaya data keuangan Anda punya pemilik yang jelas dan aman. Bot Telegram tidak membuat akun — bot hanya menautkan chat Anda ke akun web yang sudah ada.",
  },
  {
    question: "Kenapa bot tidak mengirim kode tautan ke chat?",
    answer:
      "Kode sengaja dibuat dari dasbor web, bukan dari bot. Dengan begitu, kode hanya bisa dibuat oleh orang yang sudah login ke akun Anda. Bot hanya menerima kode lewat perintah /start KODE.",
  },
  {
    question: "Berapa lama kode tautan berlaku?",
    answer:
      "Kode berlaku 15 menit dan hanya bisa dipakai sekali. Kalau kedaluwarsa, buat kode baru dari halaman Hubungkan Telegram.",
  },
  {
    question: "Bagaimana cara mencatat transaksi?",
    answer:
      "Setelah Telegram terhubung, kirim pesan seperti “kopi 25rb”, “makan siang 35 ribu kemarin”, atau “gaji 8jt”. Transaksi yang jelas langsung disimpan; yang ambigu akan dikonfirmasi dulu lewat tombol.",
  },
  {
    question: "Bisa mencatat dari foto struk?",
    answer:
      "Bisa. Kirim foto bon belanja ke bot — sistem membaca total, tanggal, dan toko, lalu meminta satu konfirmasi sebelum menyimpan. Foto hanya diproses di memori dan tidak disimpan. Kuota AI dibatasi per hari.",
  },
  {
    question: "Data saya aman dan bisa dihapus?",
    answer:
      "Setiap akun terisolasi dengan Row Level Security. Di Pengaturan → Data & Privasi Anda bisa mengunduh seluruh data sebagai JSON atau menghapus akun beserta semua datanya secara permanen.",
  },
  {
    question: "Bagaimana melihat laporan lewat Telegram?",
    answer:
      "Ketik /ringkasan untuk ringkasan bulan ini, atau /laporan untuk laporan lengkap (pemasukan, pengeluaran, kategori, dan anggaran). /laporan bulan_lalu atau /laporan 2026-11 untuk periode lain.",
  },
  {
    question: "Bagaimana pindah ke akun Bersama lain?",
    answer:
      "Kirim /putus di bot (atau klik Putuskan Telegram di halaman Pengaturan) untuk melepas chat dari akun lama. Lalu masuk ke akun tujuan di web, buat kode tautan baru, dan kirim /start KODE. Satu chat Telegram hanya bisa terhubung ke satu akun pada satu waktu.",
  },
  {
    question: "Bagaimana membatalkan transaksi terakhir?",
    answer:
      "Ketik /undo di bot. Perintah ini hanya membatalkan transaksi terakhir yang dicatat lewat Telegram.",
  },
];

export default function HelpPage() {
  const botHandle = process.env.TELEGRAM_BOT_USERNAME ?? "BersamaFinanceBot";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-headline-md text-headline-md text-on-surface">
          Bantuan
        </h1>
        <p className="font-caption text-caption text-on-surface-variant">
          Panduan singkat dari pendaftaran sampai mencatat transaksi.
        </p>
      </div>

      {/* Langkah koneksi */}
      <section className="ambient-shadow border-outline-variant/50 bg-surface-container-lowest rounded-xl border p-6">
        <h2 className="font-title-md text-title-md text-on-surface mb-4">
          Alur Lengkap
        </h2>
        <ol className="space-y-4">
          {[
            {
              title: "Daftar akun di web",
              body: "Buka halaman Daftar, isi nama, email, dan password. Konfirmasi email yang kami kirim.",
              icon: "person_add",
            },
            {
              title: "Buat kode tautan",
              body: "Masuk ke dasbor, buka Pengaturan → Hubungkan Telegram (atau halaman /web), lalu klik Buat Kode Tautan.",
              icon: "link",
            },
            {
              title: "Hubungkan Telegram",
              body: `Buka @${botHandle}, lalu kirim /start KODE (atau klik deep link yang muncul di halaman kode).`,
              icon: "send",
            },
            {
              title: "Mulai mencatat",
              body: "Kirim “kopi 25rb” dan konfirmasi. Transaksi langsung muncul di dasbor ini.",
              icon: "receipt_long",
            },
          ].map((step, index) => (
            <li key={step.title} className="flex items-start gap-3">
              <span className="bg-primary-fixed/50 text-primary font-label-lg text-label-lg flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-semibold tabular-nums">
                {index + 1}
              </span>
              <div>
                <p className="font-label-lg text-label-lg text-on-surface flex items-center gap-1.5">
                  <Icon name={step.icon} className="text-[18px]" />
                  {step.title}
                </p>
                <p className="font-body-md text-body-md text-on-surface-variant mt-0.5">
                  {step.body}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* Perintah bot */}
      <section className="ambient-shadow border-outline-variant/50 bg-surface-container-lowest rounded-xl border p-6">
        <h2 className="font-title-md text-title-md text-on-surface mb-4">
          Contoh & Perintah
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {[
            { code: "kopi 25rb", label: "Pengeluaran" },
            { code: "gaji 8jt", label: "Pemasukan" },
            { code: "makan malam 60rb kemarin", label: "Dengan tanggal" },
            { code: "📷 foto struk", label: "Catat dari bon" },
            { code: "/ringkasan", label: "Ringkasan bulan ini" },
            { code: "/laporan", label: "Laporan bulanan" },
            { code: "/laporan 2026-11", label: "Laporan bulan tertentu" },
            { code: "/undo", label: "Batalkan transaksi terakhir" },
            { code: "/putus", label: "Putuskan akun Telegram" },
            { code: "/help", label: "Bantuan di bot" },
            { code: "/start KODE", label: "Hubungkan akun" },
          ].map((item) => (
            <div
              key={item.code}
              className="bg-surface-container-low flex items-center justify-between gap-3 rounded-lg px-4 py-3"
            >
              <code className="font-label-md text-label-md text-on-surface">
                {item.code}
              </code>
              <span className="font-caption text-caption text-on-surface-variant text-right">
                {item.label}
              </span>
            </div>
          ))}
        </div>
        <a
          href={`https://t.me/${botHandle}`}
          target="_blank"
          rel="noopener noreferrer"
          className="bg-primary-container font-label-lg text-label-lg text-on-primary hover:bg-primary mt-4 inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 font-semibold transition-colors"
        >
          <Icon name="open_in_new" className="text-[18px]" />
          <span>Buka @{botHandle}</span>
        </a>
      </section>

      {/* FAQ */}
      <section className="ambient-shadow border-outline-variant/50 bg-surface-container-lowest rounded-xl border p-6">
        <h2 className="font-title-md text-title-md text-on-surface mb-4">
          Pertanyaan Umum
        </h2>
        <div className="space-y-4">
          {FAQ.map((item) => (
            <div key={item.question} className="border-outline-variant/40 border-b pb-4 last:border-0 last:pb-0">
              <p className="font-label-lg text-label-lg text-on-surface">
                {item.question}
              </p>
              <p className="font-body-md text-body-md text-on-surface-variant mt-1">
                {item.answer}
              </p>
            </div>
          ))}
        </div>
      </section>

      <p className="font-caption text-caption text-on-surface-variant">
        Masih bingung? Buka halaman{" "}
        <Link href="/web" className="text-primary font-semibold hover:underline">
          Hubungkan Telegram
        </Link>{" "}
        untuk membuat kode tautan, atau baca{" "}
        <Link href="/privasi" className="text-primary font-semibold hover:underline">
          Kebijakan Privasi
        </Link>
        .
      </p>
    </div>
  );
}
