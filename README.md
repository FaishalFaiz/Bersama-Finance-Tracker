<p align="center">
  <img src="public/logo-bersama.svg" alt="Logo Bersama" width="112" />
</p>

<h1 align="center">Bersama</h1>
<h3 align="center">Finance Tracker via Telegram Bot</h3>

<p align="center">
  <strong>Catat keuangan cukup dengan chat. AI yang mengategorikan, dasbor yang merapikan.</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-16.5-000000?logo=nextdotjs&logoColor=white&style=flat-square" alt="Next.js" />
  <img src="https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white&style=flat-square" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Tailwind%20CSS-4-06B6D4?logo=tailwindcss&logoColor=white&style=flat-square" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Supabase-Postgres%20%2B%20RLS-3FCF8E?logo=supabase&logoColor=white&style=flat-square" alt="Supabase" />
  <img src="https://img.shields.io/badge/Gemini-AI-8E75B2?logo=googlegemini&logoColor=white&style=flat-square" alt="Gemini" />
  <img src="https://img.shields.io/badge/Vercel-Deploy-000000?logo=vercel&logoColor=white&style=flat-square" alt="Vercel" />
  <img src="https://img.shields.io/badge/Self--Hostable-Ya-2EA043?style=flat-square" alt="Self-hostable" />
</p>

<p align="center">
  <strong>Proyek Lomba · 2026</strong><br />
  Demo publik: <a href="https://bersama-bot.vercel.app">bersama-bot.vercel.app</a>
</p>

---

## Daftar Isi

- [Tentang Bersama](#tentang-bersama)
- [Konsep Aplikasi](#konsep-aplikasi)
- [Fitur Utama](#fitur-utama)
- [Tampilan Aplikasi](#tampilan-aplikasi)
- [Alur Penggunaan](#alur-penggunaan)
- [Voice Note Telegram](#voice-note-telegram)
- [Konsep Saldo dan Dompet](#konsep-saldo-dan-dompet)
- [Teknologi](#teknologi)
- [Struktur Proyek](#struktur-proyek)
- [Menjalankan Aplikasi](#menjalankan-aplikasi)
- [Environment Variables](#environment-variables)
- [Setup Supabase](#setup-supabase)
- [Setup Bot Telegram](#setup-bot-telegram)
- [Deploy ke Vercel](#deploy-ke-vercel)
- [Panduan Edit](#panduan-edit)
- [Pengujian](#pengujian)
- [Troubleshooting](#troubleshooting)
- [Keamanan dan Privasi](#keamanan-dan-privasi)
- [Akun dan Login](#akun-dan-login)
- [Kontribusi](#kontribusi)
- [Status dan Roadmap](#status-dan-roadmap)

---

## Tentang Bersama

**Bersama** adalah aplikasi pencatat keuangan pribadi yang berjalan di dua tempat sekaligus: **bot Telegram** untuk mencatat, dan **dasbor web** untuk melihat serta mengelola data.

Pengguna tidak perlu membuka aplikasi khusus. Cukup kirim pesan seperti:

```text
makan siang 35rb kemarin
gaji 5jt
belanja bulanan 250rb dari dompet Harian
```

atau kirim **foto struk** / **voice note** (maks. 60 detik), lalu sistem akan membaca nominal, tanggal, dan kategori secara otomatis. Suara ditranskripsikan dengan `gemini-transcribe-1`, ditampilkan dulu sebagai "Didengar", lalu diproses seperti pesan teks. Semua data masuk ke dasbor web milik pengguna itu sendiri.

Aplikasi ini menggabungkan empat hal:

1. **Pencatatan tanpa friksi** — chat Telegram, bukan form panjang.
2. **AI yang membantu, bukan mengarang** — nominal dan tanggal diparse deterministik, AI dipakai untuk kategorisasi, pembacaan struk, dan transkripsi suara, lalu hasilnya divalidasi.
3. **Dasbor yang rapi** — ringkasan bulanan, riwayat, laporan, anggaran, dan dompet.
4. **Isolasi data yang serius** — Row Level Security di setiap tabel, service role hanya di server.

> "Catat sekali lewat chat, rapikan kapan saja di dasbor."

Bersama dibuat **multi-user** dan **self-hostable**: siapa pun bisa meng-clone repo ini, menyiapkan Supabase, membuat bot Telegram sendiri, lalu menjalankannya di Vercel.

---

## Konsep Aplikasi

| Pilar | Penjelasan |
| --- | --- |
| 💬 **Chat-first** | Transaksi dibuat dari pesan Telegram. Tidak ada form wajib sebelum mencatat. |
| 🤖 **AI Terkendali** | Gemini hanya mengisi bagian yang sulit (kategori, merchant, struk, transkripsi voice note). Nominal & tanggal tetap diparse aturan. |
| 🧾 **Preview sebelum simpan** | Input ambigu menjadi draf `pending` dengan tombol Simpan / Ubah Kategori / Ubah Tipe / Batal. |
| 👤 **Multi-user** | Satu bot melayani banyak akun. Setiap query dibatasi `user_id` + RLS di database. |
| 👛 **Dompet sebagai alokasi** | Dompet adalah pembagian dari saldo utama, bukan angka yang berdiri sendiri. |
| 📊 **Dasbor terstruktur** | Ringkasan bulan, tren, kategori terbesar, anggaran, dan riwayat yang bisa difilter. |
| 🔐 **Privasi sejak awal** | Foto struk dan voice note diproses di memori, consent saat daftar, ekspor data, dan hapus akun. |
| 🏠 **Self-hostable** | Schema SQL, skrip webhook, dan dokumentasi setup disertakan. |

### Prinsip desain

- **Calm Ledger** — palet hijau tenang, kartu lembut, angka `tabular-nums` agar mudah dibandingkan.
- **Mobile-first** — navigasi bawah/drawer di layar kecil, sidebar di desktop.
- **Bahasa Indonesia** untuk seluruh antarmuka dan balasan bot.
- **Komponen buatan sendiri** — tanpa shadcn/ui, Radix, atau library komponen lain.
- **Design token** di `src/app/globals.css` (`@theme` Tailwind v4), bukan warna hardcoded.

---

## Fitur Utama

| Area | Fitur |
| --- | --- |
| **Bot Telegram** | Catat pemasukan/pengeluaran dari teks, multi-transaksi dalam satu pesan, foto struk, voice note (transkripsi `gemini-transcribe-1`, preview "Didengar", maks. 60 detik), `/undo`, `/ringkasan`, `/laporan`, `/help`. |
| **AI Assistant** | Tanya jawab keuangan dengan data asli (`get_report`, `get_transactions`, `get_wallets`, dll.) dan perintah tulis (buat/ubah/hapus dompet, kategori, anggaran, transfer dompet). |
| **Parser Deterministik** | Nominal Indonesia (`25rb`, `2jt`, `1,5jt`, `50k`, `Rp 25.000`, juga angka ucapan seperti `dua puluh lima ribu`) dan tanggal WIB (`kemarin`/`kemaren`, `5 des`, `05/12`). |
| **Preview & Konfirmasi** | Draf `pending` + inline keyboard; dedupe `update_id` agar pesan ulang tidak tercatat ganda. |
| **Dasbor** | Kartu pemasukan/pengeluaran/saldo bulan ini, dompet, transaksi terbaru, target anggaran, porsi pengeluaran. Tombol **Tambah Transaksi** membuka modal input pemasukan/pengeluaran langsung dari web. |
| **Riwayat** | Tabel transaksi + filter tipe + pencarian + paginasi + kolom **Aksi** untuk mengubah dan menghapus transaksi (dengan konfirmasi), plus tombol Tambah Transaksi. |
| **Laporan** | Tren bulanan, kategori terbesar, saldo akhir bulan, tips otomatis. |
| **Dompet & Kategori** | CRUD dompet/kategori, alokasi saldo, peringatan over-alokasi, transfer antar dompet. |
| **Anggaran** | Anggaran bulanan per kategori, progress bar, status over-budget. |
| **Akun** | Daftar, masuk, verifikasi email, lupa/reset password, rate limit, tautan Telegram sekali pakai. |
| **Privasi** | Halaman kebijakan privasi, consent saat daftar, ekspor data JSON, hapus akun total. |
| **Batas AI** | Kuota harian per pengguna (`AI_DAILY_LIMIT`) + rate limit per chat. |

---

## Tampilan Aplikasi

| Landing page | Dasbor |
| --- | --- |
| <img src="docs/screenshots/landing_screenshot.png" alt="Landing page Bersama" width="100%" /> | <img src="docs/screenshots/dashboard_screenshot.png" alt="Dasbor Bersama" width="100%" /> |

> Screenshot tersimpan di `docs/screenshots/`. Tambahkan gambar baru di folder itu lalu rujuk dengan path relatif.

---

## Alur Penggunaan

```mermaid
flowchart TD
    A[Pengguna kirim pesan / foto / voice note ke bot] --> B[Telegram memanggil /api/telegram]
    B --> C{Secret valid?}
    C -- tidak --> X[Abaikan request]
    C -- ya --> D{Dedupe update_id}
    D -- sudah pernah --> X
    D -- baru --> V{Pesan voice note?}
    V -- ya --> T[Download audio di memori → transkripsi Gemini]
    T --> U[Balas Didengar lalu jadikan teks]
    V -- tidak --> E[Parser nominal + tanggal]
    U --> E
    E --> F[Gemini: kategori / struk / tool]
    F --> G{Input jelas?}
    G -- ya --> H[Simpan confirmed]
    G -- tidak --> I[Simpan pending + tombol konfirmasi]
    I --> J[Pengguna menekan Simpan]
    J --> H
    H --> K[(transactions)]
    K --> L[(wallets via trigger)]
    L --> M[Dasbor web]
```

### Perintah bot

| Perintah | Fungsi |
| --- | --- |
| `/start KODE` | Menautkan chat Telegram ke akun web dengan kode 8 karakter. |
| `/start` | Sapaan + petunjuk menautkan akun. |
| `/help` | Daftar kemampuan bot dan contoh pesan. |
| `/ringkasan` | Ringkasan bulan berjalan (masuk, keluar, saldo, kategori terbesar). |
| `/laporan [periode]` | Laporan lengkap; periode bisa `bulan_lalu`, `kemarin`, atau `2026-11`. |
| `/undo` | Menghapus transaksi Telegram terakhir. |
| `/putus` | Melepas tautan Telegram dari akun. |

---

## Voice Note Telegram

Selain teks dan foto struk, bot bisa menerima **voice note** (pesan suara Telegram, bukan file audio/dokumen) di chat pribadi. Audio tidak disimpan — hanya ditranskripsikan di memori, lalu hasilnya diproses persis seperti pesan teks.

### Cara kerja

1. Webhook memvalidasi `message.voice` dengan Zod, memastikan akun sudah tertaut, lalu mengecek rate limit chat.
2. Batas yang diperiksa lebih dulu: durasi **maks. 60 detik** dan ukuran **maks. 5 MB**.
3. Audio diunduh ke memori, tipe MIME dideteksi dari byte awal (`audio/ogg` Opus, `audio/mpeg`, `audio/wav`, `audio/mp4`).
4. Transkripsi memakai model `gemini-transcribe-1` (bisa diganti lewat `GEMINI_TRANSCRIBE_MODEL`) melalui endpoint **`v1beta`**. Model ini menolak developer instruction dan JSON mode, jadi prompt dikirim di user turn dan output teks biasa divalidasi Zod (maks. 1.000 karakter).
5. Bot membalas dulu `🎙️ Didengar: "..."` agar pengguna tahu apa yang terdengar, lalu transkrip masuk ke **pipeline teks yang sama**: parser nominal/tanggal, fast path, draf pending + tombol konfirmasi, kategorisasi AI, multi-transaksi, dompet, pertanyaan laporan, dan manajemen.
6. Transkrip **tidak pernah memicu slash command**; ucapan seperti "/start" atau "/undo" diproses sebagai teks biasa.
7. Transaksi tetap tercatat dengan `source = 'text'` dan `raw_input` berisi transkrip. Tidak ada tabel atau migration tambahan.

### Contoh

Voice note:

> "beli kopi dua puluh lima ribu dari dompet harian"

Bot membalas:

> 🎙️ Didengar: "beli kopi dua puluh lima ribu dari dompet harian."

Lalu mencatat pengeluaran **Rp25.000** kategori Makanan & Minuman dari dompet Harian.

Karena model transkripsi menulis nominal sebagai kata, parser nominal mendukung angka ucapan Indonesia: `dua puluh lima ribu`, `lima ratus ribu`, `delapan juta`, `satu setengah juta`, `dua koma lima juta`, `seribu`, `sejuta`, dan sejenisnya. Parser tanggal dan petunjuk dompet juga menerima `kemarin` maupun `kemaren`.

### Batas dan pesan error

| Kondisi | Respons bot |
| --- | --- |
| Durasi > 60 detik | Voice note terlalu panjang, minta rekam ulang atau ketik |
| Ukuran > 5 MB | Voice note terlalu besar untuk diproses |
| Gagal mengunduh dari Telegram | Gagal mengambil file voice note |
| Gemini gagal / error | "Maaf, voice note ini belum bisa saya transkripsikan." |
| Transkrip kosong | Tidak mendengar ucapan yang jelas |
| Kuota AI habis | Kuota harian habis — 1 voice note memakai 1 kuota AI |
| Chat belum tertaut | Pesan untuk menautkan akun lewat `/start KODE` |
| Voice note di grup/channel | Diabaikan (bot hanya melayani chat pribadi) |

### Privasi dan kuota

- Audio hanya hidup di memori selama request: diunduh, ditranskripsikan, lalu dibuang. Tidak ditulis ke disk, Supabase Storage, atau database.
- Satu voice note = **1 permintaan kuota AI** (`AI_DAILY_LIMIT`), termasuk langkah AI lanjutan setelah transkripsi.
- Rate limit chat dicek sekali per voice note.

### File terkait

- `src/lib/telegram/voice.ts` — unduh audio di memori, batas 60 detik / 5 MB, deteksi MIME.
- `src/lib/gemini/transcribe.ts` — panggilan `gemini-transcribe-1` via `v1beta` + validasi output.
- `src/lib/gemini/client.ts` — pool client `v1beta` dan `withGeminiFallback`.
- `src/lib/telegram/handle-message.ts` — `handleVoiceMessage()` dan `handleTextMessage()` bersama.
- `src/lib/telegram/messages.ts` — preview "Didengar" dan seluruh pesan error voice.
- `src/lib/parsers/amount.ts` — parser nominal ucapan Indonesia.
- `src/lib/validators/telegram.ts` dan `src/lib/validators/ai.ts` — schema `message.voice` dan transkrip.

---

## Konsep Saldo dan Dompet

Ini bagian yang paling sering disalahpahami, jadi dibaca dulu sebelum mengubah kode dompet.

```mermaid
flowchart LR
    A[Pemasukan] --> C[Saldo Utama]
    B[Pengeluaran] --> C
    C --> D[Dompet 1]
    C --> E[Dompet 2]
    C --> F[Belum dialokasikan]
```

| Istilah | Arti |
| --- | --- |
| **Saldo utama** | Pemasukan dikurangi pengeluaran dari **seluruh** transaksi `confirmed` (bukan hanya bulan ini). |
| **Dompet** | Pembagian dari saldo utama. Contoh: saldo Rp5.000.000 → Dompet Harian Rp2.500.000 + Dompet Nikah Rp2.500.000. |
| **Belum dialokasikan** | Saldo utama yang belum dibagi ke dompet mana pun. |
| **Transfer dompet** | Memindahkan saldo antar dompet. Total alokasi tidak berubah. |

Aturan yang dijaga sistem:

1. **Total dompet tidak boleh melebihi saldo utama.** Pembuatan/penambahan dompet ditolak dengan pesan jelas bila melewati sisa saldo.
2. **Tidak ada dana yang terhitung dua kali.** Satu rupiah hanya berada di satu dompet atau di bagian "belum dialokasikan".
3. **Transaksi bisa menempel ke dompet.** Tulis `... dari dompet Harian` atau `... ke dompet Gajian`; pengeluaran mengurangi dompet itu, pemasukan menambahnya. Bila pengguna hanya punya satu dompet, transaksi otomatis memakai dompet tersebut.
4. **Saldo dompet disinkronkan database.** Trigger `sync_wallet_balance` menyesuaikan saldo saat transaksi dibuat, diubah tipenya, dikonfirmasi, atau dihapus.
5. **Data lama bisa diselaraskan.** Jalankan `select public.recalculate_wallet_balances('<user_id>');` setelah migration.

Kode terkait:

- `src/lib/wallets/allocation.ts` — perhitungan & validasi alokasi.
- `src/lib/wallets/hint.ts` — membaca nama dompet dari pesan.
- `src/actions/wallets.ts` — CRUD + transfer di web.
- `src/lib/telegram/manage.ts` — CRUD + transfer dari bot/AI.
- `supabase/migrations/20261216000000_wallet_allocation.sql` — trigger & fungsi SQL.

---

## Teknologi

| Komponen | Pilihan |
| --- | --- |
| Framework | Next.js 16.5 (App Router, Turbopack, Cache Components) |
| Bahasa | TypeScript strict |
| UI | Tailwind CSS 4 + komponen custom (Material Symbols) |
| Database | Supabase Postgres + Row Level Security |
| Auth | Supabase Auth (email/password, verifikasi email, reset password) |
| AI | Google Gemini via `@google/genai` (teks, vision, function calling) |
| Grafik | Recharts |
| Validasi | Zod |
| Data fetching | Server Components + Server Actions |
| Deploy | Vercel |
| Bot | Telegram Bot API (webhook) |

---

## Struktur Proyek

```text
bersama-finance-tracker/
├── docs/
│   ├── screenshots/                 # Screenshot landing & dashboard
│   ├── email-setup.md               # Troubleshooting SMTP & URL Supabase
│   └── email-templates.md           # Template email brand Bersama
├── public/
│   └── logo-bersama.svg
├── scripts/
│   ├── set-webhook.mjs              # Daftarkan webhook Telegram
│   ├── delete-webhook.mjs
│   ├── webhook-info.mjs
│   ├── create-link-code.mjs         # Buat kode tautan via CLI
│   ├── test-smtp.mjs                # Uji kredensial SMTP
│   └── verify-isolation.mjs         # Uji isolasi data 2 user
├── src/
│   ├── app/
│   │   ├── (auth)/                  # /login, /register
│   │   ├── (dashboard)/             # /dashboard, /riwayat, /dompet, /laporan, /anggaran, /pengaturan, /bantuan
│   │   ├── api/
│   │   │   ├── telegram/            # Webhook bot
│   │   │   └── export/              # Ekspor data JSON
│   │   ├── auth/                    # callback, reset/update password, verifikasi
│   │   ├── web/                     # Halaman magic-link Telegram
│   │   ├── page.tsx                 # Landing page
│   │   └── globals.css              # Design token Tailwind v4
│   ├── actions/                     # Server Actions (auth, wallet, budget, dll.)
│   ├── components/
│   │   ├── auth/                    # Form & shell auth
│   │   ├── dashboard/               # Komponen dasbor, riwayat, laporan
│   │   ├── dompet/                  # Wallet & category manager
│   │   ├── landing/                 # Section landing page
│   │   ├── layout/                  # Sidebar, mobile nav
│   │   ├── pengaturan/              # Profil, Telegram, hapus akun
│   │   └── ui/                      # Primitives (Field, Modal, Icon, dll.)
│   ├── lib/
│   │   ├── gemini/                  # Client, prompt, tool calling, vision
│   │   ├── parsers/                 # Nominal, tanggal, intent, segmen
│   │   ├── supabase/                # browser, server, admin, queries
│   │   ├── telegram/                # Webhook handler, manage, messages
│   │   ├── wallets/                 # Aturan alokasi & hint dompet
│   │   └── utils/                   # format, cn, periode, datetime
│   ├── types/database.ts
│   └── proxy.ts                     # Auth guard Next.js 16 (pengganti middleware)
├── supabase/
│   ├── schema.sql                   # DDL lengkap: tabel, RLS, trigger, realtime
│   └── migrations/                  # Migrasi tambahan (wajib dijalankan)
├── AGENTS.md                        # Konvensi repo untuk coding agent
├── DESIGN.md                        # Token & panduan desain
├── PROJECT_STATE.md                 # Catatan progres antar sesi
└── .env.example
```

---

## Menjalankan Aplikasi

### Prasyarat

- **Node.js 20.9+** (disarankan 22) dan **npm**
- Project **Supabase** (Postgres + Auth)
- **Gemini API key** dari Google AI Studio
- **Bot Telegram** dari [@BotFather](https://t.me/BotFather)
- Akun **Vercel** (untuk produksi) atau tunnel HTTPS seperti ngrok/cloudflared (untuk uji webhook lokal)

### 1. Clone dan install

```bash
git clone https://github.com/FaishalFaiz/Bersama-Finance-Tracker.git
cd Bersama-Finance-Tracker
npm install
cp .env.example .env.local
```

Isi `.env.local` mengikuti tabel [Environment Variables](#environment-variables).

### 2. Jalankan development

```bash
npm run dev
```

Buka <http://localhost:3000>.

### 3. Build produksi

```bash
npm run typecheck
npm run lint
npm run build
npm run start
```

---

## Environment Variables

| Variable | Wajib | Keterangan |
| --- | --- | --- |
| `NEXT_PUBLIC_APP_URL` | ✅ | URL publik aplikasi. Dipakai untuk tautan email & deep link bot. |
| `NEXT_PUBLIC_APP_NAME` | — | Default `Bersama`. |
| `NEXT_PUBLIC_SUPABASE_URL` | ✅ | URL project Supabase. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | ✅ | Anon/publishable key (aman di browser, dibatasi RLS). |
| `SUPABASE_SERVICE_ROLE_KEY` | ✅ | **Server-only**, melewati RLS. Jangan pernah diekspos ke browser. |
| `GEMINI_API_KEY` | ✅ | Satu API key Gemini. |
| `GEMINI_API_KEYS` | — | Beberapa key dipisah koma; rotasi otomatis saat kuota habis. |
| `GEMINI_MODEL` | — | Model default, mis. `gemini-3.5-flash-lite`. |
| `GEMINI_CHAT_MODEL` | — | Model untuk asisten function calling. Kosong = ikut `GEMINI_MODEL`. |
| `GEMINI_WRITE_MODEL` | — | Model untuk operasi tulis dompet/kategori/anggaran. Kosong = ikut chat. |
| `GEMINI_TRANSCRIBE_MODEL` | — | Model transkripsi voice note Telegram (otomatis memakai endpoint `v1beta`). Kosong = `gemini-transcribe-1`. |
| `AI_DAILY_LIMIT` | — | Kuota AI harian per pengguna (default `40`). Satu voice note memakai 1 kuota. |
| `TELEGRAM_BOT_TOKEN` | ✅ | Token dari @BotFather. |
| `TELEGRAM_BOT_USERNAME` | — | Username bot tanpa `@`, default `BersamaFinanceBot`. |
| `TELEGRAM_WEBHOOK_SECRET` | ✅ | String acak; diverifikasi di setiap request webhook. |
| `FONNTE_TOKEN` / `FONNTE_DEVICE_ID` | — | Opsional, disiapkan untuk adaptor WhatsApp. |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` / `SMTP_FROM` | — | Hanya dipakai `npm run smtp:test` untuk mendiagnosis SMTP. Email auth tetap dikirim oleh Supabase. |

> ⚠️ `.env.local` sudah di-`.gitignore`. Hanya `.env.example` yang ikut di-commit. Jangan pernah menaruh service role key di kode client.

---

## Setup Supabase

1. Buat project baru di [supabase.com](https://supabase.com).
2. Buka **SQL Editor**, salin seluruh isi `supabase/schema.sql`, lalu **Run**.
   - Membuat 10 tabel (`profiles`, `identities`, `link_codes`, `categories`, `wallets`, `transactions`, `budgets`, `merchant_rules`, `usage_counters`, `processed_updates`), index, RLS, trigger `handle_new_user()`, 11 kategori default, dan publication realtime.
3. Jalankan migrasi dompet: salin `supabase/migrations/20261216000000_wallet_allocation.sql` ke SQL Editor, lalu **Run**.
   - Menambahkan trigger `sync_wallet_balance`, fungsi `wallet_effect`, `user_lifetime_summary`, dan `recalculate_wallet_balances`.
   - Bila sudah punya data lama, selaraskan:
     ```sql
     select public.recalculate_wallet_balances('USER_ID_ANDA');
     ```
4. Buka **Authentication → URL Configuration**:
   - **Site URL**: `http://localhost:3000` (lokal) atau domain produksi.
   - **Redirect URLs**:
     - `http://localhost:3000/auth/callback`
     - `https://<domain-produksi>/auth/callback`
     - Bila memakai preview Vercel: `https://*-<team-slug>.vercel.app/**`
   - Penjelasan lengkap ada di `docs/email-setup.md`.
5. **Authentication → Providers → Email**:
   - Untuk demo cepat, matikan **Confirm email**.
   - Untuk produksi, biarkan aktif dan isi SMTP sendiri (Brevo/Resend/SendGrid). Lihat `docs/email-setup.md` dan `docs/email-templates.md`.

Setelah schema dijalankan, setiap user baru otomatis mendapat row `profiles` + 11 kategori default.

---

## Setup Bot Telegram

1. Chat [@BotFather](https://t.me/BotFather) → `/newbot` → simpan **token** dan **username**.
2. Isi `.env.local`:
   ```env
   TELEGRAM_BOT_TOKEN="123456:ABC..."
   TELEGRAM_BOT_USERNAME="NamaBotAnda"
   TELEGRAM_WEBHOOK_SECRET="string-acak-panjang"
   ```
3. Deploy ke Vercel atau jalankan tunnel HTTPS (Telegram mewajibkan HTTPS).
4. Daftarkan webhook:
   ```bash
   npm run bot:set-webhook -- --url https://domain-anda.com
   ```
   Cek status:
   ```bash
   npm run bot:info
   ```
5. Tautkan akun dari web:
   - Masuk ke `/pengaturan` → **Hubungkan Telegram** → **Buat Kode Tautan**.
   - Kirim `/start KODE` (8 karakter, berlaku 15 menit, disimpan sebagai hash) ke bot.
   - Atau lewat CLI:
     ```bash
     npm run bot:link -- --email you@example.com
     ```

> Bot hanya melayani **chat pribadi**. Grup/channel diabaikan. Satu chat hanya bisa tertaut ke satu akun.

---

## Deploy ke Vercel

1. Push repo ke GitHub, lalu import project di Vercel.
2. Tambahkan **semua** environment variable dari tabel di atas.
   - `SUPABASE_SERVICE_ROLE_KEY`, `TELEGRAM_BOT_TOKEN`, `GEMINI_API_KEY` hanya sebagai server env.
   - Set `NEXT_PUBLIC_APP_URL` = domain produksi untuk **All Environments** agar tautan email tidak berubah-ubah.
3. Deploy.
4. Perbarui **Site URL** dan **Redirect URLs** di Supabase ke domain produksi.
5. Jalankan ulang `npm run bot:set-webhook -- --url https://domain-produksi`.
6. Jangan lupa menjalankan `supabase/schema.sql` + migrasi dompet di project Supabase produksi.

> Integrasi Vercel↔Supabase kadang menimpa Site URL setiap deploy. Solusinya ada di `docs/email-setup.md`.

---

## Panduan Edit

### Ingin mengubah apa?

| Kebutuhan | File utama |
| --- | --- |
| Warna, font, spacing, shadow | `DESIGN.md` + `src/app/globals.css` (`@theme`) |
| Landing page | `src/components/landing/*`, `src/app/page.tsx` |
| Dasbor & kartu metrik | `src/app/(dashboard)/dashboard/page.tsx`, `src/components/dashboard/*` |
| Riwayat & filter | `src/app/(dashboard)/riwayat/page.tsx`, `src/components/dashboard/riwayat-client.tsx` |
| Form transaksi web (tambah/edit/hapus) | `src/components/transactions/*`, `src/actions/transactions.ts` |
| Dompet & kategori | `src/app/(dashboard)/dompet/page.tsx`, `src/components/dompet/*` |
| Aturan alokasi & transfer | `src/lib/wallets/*`, `src/actions/wallets.ts` |
| Anggaran | `src/actions/budgets.ts`, `src/components/anggaran/*` |
| Balasan & teks bot | `src/lib/telegram/messages.ts` |
| Routing pesan & perintah bot | `src/lib/telegram/handle-message.ts`, `src/lib/parsers/intent.ts` |
| Voice note Telegram | `src/lib/telegram/voice.ts`, `src/lib/gemini/transcribe.ts`, `src/lib/telegram/handle-message.ts` |
| Prompt & tool AI | `src/lib/gemini/chat.ts`, `categorize.ts`, `vision.ts`, `prompts.ts` |
| Parser nominal/tanggal | `src/lib/parsers/amount.ts`, `date.ts`, `transaction.ts` |
| Query database | `src/lib/supabase/queries.ts` |
| Schema, RLS, trigger | `supabase/schema.sql`, `supabase/migrations/*` |
| Auth & keamanan | `src/actions/auth.ts`, `src/actions/password-reset.ts`, `src/proxy.ts` |
| Template email | `docs/email-templates.md` |

### Menambah halaman dasbor

1. Buat `src/app/(dashboard)/nama-halaman/page.tsx`.
2. Tambahkan menu di `src/components/layout/nav-items.ts` (dipakai sidebar & mobile nav).
3. Ambil data lewat helper di `src/lib/supabase/queries.ts` (selalu dengan `user_id`).
4. Bungkus komponen yang memakai `useSearchParams()` dengan `<Suspense>` (wajib untuk `cacheComponents`).

### Konvensi kode

- **Server Components by default**; `'use client'` hanya untuk state/event/browser API.
- **Mutasi lewat Server Actions** + validasi **Zod**.
- **Service role hanya di server** (`src/lib/supabase/admin.ts`), jangan pernah di client component.
- **Setiap query tabel user wajib filter `user_id`** meskipun RLS sudah aktif.
- **Jangan pakai library UI**; semua komponen dibuat manual dengan token desain.
- **Jangan commit secret**; hanya `.env.example`.
- Jalankan `npm run typecheck`, `npm run lint`, dan `npm run build` sebelum push.

> Baca `AGENTS.md` untuk aturan lengkap repo ini (termasuk catatan Next.js 16: `proxy.ts`, `params` async, `cookies()` async).

---

## Pengujian

```bash
npm run typecheck      # TypeScript strict
npm run lint           # ESLint
npm run build          # Production build
npm run test:isolation # Uji RLS 2 user (butuh schema + service role)
npm run smtp:test      # Diagnosa kredensial SMTP (opsional)
```

Checklist manual yang disarankan:

- Daftar akun baru → verifikasi email → masuk dasbor.
- Buat kode tautan → `/start KODE` → bot membalas dengan nama akun.
- Kirim `kopi 25rb` → tersimpan langsung; kirim pesan ambigu → muncul tombol konfirmasi.
- Kirim foto struk → hasil terbaca masuk sebagai transaksi/draf.
- Kirim voice note (≤60 detik) → bot membalas "🎙️ Didengar: ..." lalu memprosesnya seperti pesan teks; voice >60 detik ditolak.
- Klik **Tambah Transaksi** di Dasbor atau Riwayat → isi tipe, nominal, kategori, dompet, tanggal, lalu simpan; cek saldo dompet & ringkasan ikut berubah.
- Di Riwayat, klik ikon edit untuk mengubah transaksi dan ikon hapus untuk menghapus (dengan konfirmasi); cek saldo dompet kembali menyesuaikan.
- Catat pemasukan 5jt → buat dua dompet 2,5jt → coba dompet ketiga 2,5jt (harus ditolak).
- Catat `makan 50rb dari dompet Harian` → saldo dompet turun, total tetap ≤ saldo utama.
- Pindahkan saldo antar dompet dari web & bot → total tidak berubah.
- `/ringkasan`, `/laporan`, `/undo` berjalan.
- Ekspor data (`/api/export`) dan hapus akun berhasil.

---

## Troubleshooting

| Gejala | Penyebab umum | Solusi |
| --- | --- | --- |
| `PGRST205` / table not found | `schema.sql` belum dijalankan | Jalankan schema di SQL Editor Supabase. |
| Saldo dompet tidak ikut berubah | Migrasi dompet belum dijalankan | Jalankan `supabase/migrations/20261216000000_wallet_allocation.sql`, lalu recalculate. |
| "Total dompet melebihi saldo" | Data lama tidak sinkron dengan transaksi | Kurangi saldo dompet atau jalankan `recalculate_wallet_balances`. |
| Bot tidak membalas | Webhook salah / secret beda / URL bukan HTTPS | Cek `npm run bot:info`, set ulang webhook, pastikan secret sama. |
| Gemini 401 / "asisten tidak tersedia" | API key invalid atau kosong | Periksa `GEMINI_API_KEY`/`GEMINI_API_KEYS`; key invalid tidak di-retry. |
| Gemini 429 / kuota habis | Kuota project bersama | Tunggu reset, ganti key, atau naikkan `AI_DAILY_LIMIT` dengan bijak. |
| Voice note selalu gagal ditranskripsi | `gemini-transcribe-1` hanya ada di API `v1beta`, sedangkan SDK default `v1` | Sudah ditangani di `withGeminiFallback(..., { apiVersion: "v1beta" })`; pastikan deploy memakai versi terbaru. |
| Voice note ditolak "terlalu panjang" / "terlalu besar" | Melebihi batas 60 detik atau 5 MB | Rekam ulang lebih singkat, atau ketik transaksinya. |
| Signup gagal "Error sending confirmation email" | SMTP Supabase salah | Ikuti `docs/email-setup.md`, uji dengan `npm run smtp:test`. |
| Tautan email mengarah ke URL preview | Site URL Supabase tertimpa | Set `NEXT_PUBLIC_APP_URL` untuk All Environments + allowlist redirect (lihat `docs/email-setup.md`). |
| Build gagal karena `useSearchParams` | `cacheComponents` aktif | Bungkus komponen dengan `<Suspense>`. |
| Redirect login berulang | Email belum terverifikasi | Cek `/auth/verify-email` atau matikan Confirm email untuk demo. |

---

## Keamanan dan Privasi

- **RLS aktif** di semua tabel user: policy `auth.uid() = user_id`.
- **Defence in depth**: helper query selalu menambahkan filter `user_id` eksplisit.
- **Service role** hanya dipakai server (bot, admin, ekspor) dan tidak pernah masuk bundle browser.
- **Webhook Telegram** memverifikasi `X-Telegram-Bot-Api-Secret-Token` dan melakukan dedupe `update_id`.
- **Chat pribadi saja**; update dari grup/channel diabaikan.
- **Kode tautan** berlaku sekali, kedaluwarsa 15 menit, disimpan sebagai hash.
- **Foto struk** diproses di memori dan tidak disimpan; hanya hasil ekstraksi yang masuk database.
- **Voice note** (maks. 60 detik / 5 MB) diunduh dan ditranskripsikan di memori, tidak disimpan ke disk/Storage; hanya teks transkrip yang menjadi `raw_input` transaksi.
- **Rate limit** untuk login, daftar, magic link, reset password, update password, dan chat.
- **Kuota AI harian** per pengguna untuk menjaga kuota Gemini gratis bersama.
- **Kontrol pengguna**: halaman kebijakan privasi, consent saat daftar, ekspor data JSON, dan hapus akun total.

---

## Akun dan Login

Versi ini memakai **satu jalur pendaftaran**: akun dibuat di web, lalu chat Telegram ditautkan.

```mermaid
flowchart TD
    A[Daftar di /register] --> B[Verifikasi email]
    B --> C[Masuk dasbor]
    C --> D[Pengaturan → Buat Kode Tautan]
    D --> E[Kirim /start KODE ke bot]
    E --> F[Chat tertaut ke akun]
    F --> G[Catat lewat chat]
```

- **Lupa password** tersedia di halaman login; tautan reset dikirim lewat email.
- **Verifikasi email** wajib sebelum masuk (bisa dimatikan untuk demo).
- **Rate limit**: login 5/15 menit, daftar 3/15 menit, magic link & reset 3/15 menit.
- **Tidak ada akun demo bawaan** — daftar akun sendiri agar data tetap bersih.
- **Pindah akun Telegram**: `/putus` di bot, lalu buat kode baru dari akun web yang benar.

---

## Kontribusi

1. Fork repo, lalu buat branch baru:
   ```bash
   git checkout -b fitur/nama-fitur
   ```
2. Ikuti konvensi di `AGENTS.md` dan token desain di `DESIGN.md`.
3. Pastikan `npm run typecheck`, `npm run lint`, dan `npm run build` lolos.
4. Update `PROJECT_STATE.md` bila mengubah arsitektur atau alur.
5. Buka Pull Request dengan ringkasan perubahan + langkah verifikasi.

> Sebelum rilis, hapus endpoint development: `src/app/api/dev-chat/route.ts` dan `src/app/api/dev-manage/route.ts`.

---

## Status dan Roadmap

**Sudah tersedia**

- [x] Fondasi Next.js 16 + Supabase + RLS + Auth
- [x] Bot Telegram: teks, multi-transaksi, foto struk, voice note (transkripsi Gemini), preview & konfirmasi
- [x] AI assistant: tanya jawab + perintah tulis (dompet, kategori, anggaran, transfer)
- [x] Dasbor, riwayat, laporan, anggaran, dompet & kategori
- [x] Dompet sebagai pembagian saldo + sinkronisasi transaksi via trigger
- [x] Verifikasi email, reset password, rate limit
- [x] Consent, kebijakan privasi, ekspor data, hapus akun
- [x] Kuota AI harian + rotasi API key

**Rencana berikutnya**

- [ ] Belajar dari koreksi merchant → kategori (`merchant_rules` sudah tersedia di schema)
- [ ] Insight otomatis & rekomendasi hemat yang lebih kaya
- [ ] Realtime subscription di dasbor
- [ ] Adaptor WhatsApp via Fonnte
- [ ] Data demo + video demo untuk penjurian

---

<p align="center">
  <strong>Bersama</strong> — <em>Catat sekali lewat chat, rapikan kapan saja di dasbor.</em>
</p>

<p align="center">
  Dibuat dengan ❤️ menggunakan Next.js, Supabase, dan Gemini.<br />
  <strong>2026</strong>
</p>
