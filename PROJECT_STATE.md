# PROJECT_STATE.md — Bersama Finance Tracker

> State persistensi, rencana kerja, dan catatan handoff antar sesi.
> **Wajib di-update oleh agent di akhir setiap sesi.**

---

## 📅 Metadata

| Field | Value |
|-------|-------|
| **Project** | Bersama Finance Tracker |
| **Started** | 2026-12-12 |
| **Current Phase** | Fase 3 + Sprint 1–3 selesai (fast path bot, CRUD web, laporan Telegram) |
| **Current Session** | 8 (Sprint 3: putus/pindah akun Telegram + /ringkasan & /laporan) |
| **Last Updated** | 2026-12-14 |
| **Next Session Target** | Fase 4: foto struk (Gemini Vision), limit AI harian, privasi & hapus akun |

---

## 🎯 Rencana Kerja (Work Plan)

### ✅ Completed
- [x] Analisis Brief & 6 design reference
- [x] Pembuatan `AGENTS.md` + `PROJECT_STATE.md`
- [x] `tsconfig.json` strict + `next-env.d.ts` (auto)
- [x] Prettier config + scripts npm (`typecheck`, `format`, `lint:fix`, `bot:*`)
- [x] Dependencies terpasang (Supabase, Gemini, Zod, SWR, Recharts, date-fns, clsx, tailwind-merge, lucide-react)
- [x] `next.config.mjs` → `next.config.ts` (cacheComponents, partialPrefetching, Turbopack CSS)
- [x] `.env.example` + `.env.local` (gitignored)
- [x] Design tokens Tailwind v4 di `globals.css` (colors, typography, spacing, utilities)
- [x] `src/app/layout.tsx` — Plus Jakarta Sans + Inter via `next/font/google`, Material Symbols
- [x] Utilities: `cn`, format rupiah/tanggal (`src/lib/utils/`)
- [x] Supabase clients: browser, server, admin, queries (`src/lib/supabase/`)
- [x] `supabase/schema.sql` — 10 tabel + indexes + RLS + trigger + realtime
- [x] `src/types/database.ts`
- [x] Auth: login, register, callback, server actions, `src/proxy.ts` guard
- [x] Landing page custom components (Header, Hero, Problem, Bento, Benefits, Comparison, CTA, Footer)
- [x] Dashboard placeholder protected + ringkasan bulanan
- [x] Scripts bot Telegram (`set-webhook`, `delete-webhook`, `webhook-info`, `create-link-code`) + `test:isolation`
- [x] README setup/deploy, `.gitignore` allow `.env.example`
- [x] `npm run typecheck` & `npm run lint` & `npm run build` lolos
- [x] Kredensial Supabase diverifikasi live: `createUser` + `signInWithPassword` via API berhasil
- [x] `supabase/schema.sql` divalidasi di PGlite: 10 tabel, 35 policy, 7 trigger, 11 kategori default, uji RLS A/B lolos
- [x] Graceful state saat tabel belum ada: `/dashboard` menampilkan panduan setup
- [x] `(dashboard)/error.tsx` — error boundary dengan tombol "Coba lagi"

### 🤖 Fase 2 — Bot Telegram + Teks (inti selesai)
- [x] Webhook `/api/telegram` — verifikasi secret `X-Telegram-Bot-Api-Secret-Token`, dedupe `processed_updates`, skema Zod
- [x] Parser nominal Indonesia: `25rb`, `2jt`, `1,5jt`, `50k`, `Rp 25.000`, dll (`src/lib/parsers/amount.ts`)
- [x] Parser tanggal WIB: `kemarin`, `tanggal 3`, `5 des`, `05/12` (`src/lib/parsers/date.ts`)
- [x] Deteksi tipe pemasukan/pengeluaran + hint kategori (`src/lib/parsers/transaction.ts`)
- [x] Gemini klien + prompt kategorisasi + validasi Zod (`src/lib/gemini/`)
- [x] Kuota AI harian per user (`usage_counters`, `src/lib/telegram/quota.ts`)
- [x] Akun Telegram linking via kode 8 karakter (`link_codes`, `src/lib/telegram/accounts.ts`)
- [x] Buat transaksi pending + dedupe by `source_message_id` (`src/lib/telegram/transactions.ts`)
- [x] Preview flow: inline keyboard Simpan / Kategori / Tipe / Batal + callback handler (`src/lib/telegram/handle-callback.ts`)
- [x] `/start KODE`, `/help`, `/undo` (`src/lib/telegram/handle-message.ts`)
- [x] Script `npm run bot:link -- --email ...` buat kode tautan
- [x] Uji E2E lengkap (daftar → profil → kategori → link → parse → Gemini → insert → konfirmasi → ringkasan → isolasi RLS → undo → hapus): lolos

### 🌐 Fase 3 — Dashboard Web (selesai & build lolos)
- [x] Sidebar layout (Dasbor, Riwayat, Dompet & Kategori, Laporan, Anggaran, Pengaturan, Bantuan) — `src/components/layout/sidebar.tsx`
- [x] Dashboard utama — Telegram banner, 3 metric cards, dompet, transaksi terbaru, target anggaran, porsi pengeluaran (`src/app/(dashboard)/dashboard/page.tsx`)
- [x] Riwayat Transaksi — tabel + filter tipe + pencarian + paginasi (`src/app/(dashboard)/riwayat/page.tsx`, `src/components/dashboard/riwayat-client.tsx`, `src/actions/transactions.ts`)
- [x] Dompet & Kategori — total saldo, kartu dompet, kategori pengeluaran, anggaran bulanan (`src/app/(dashboard)/dompet/page.tsx`)
- [x] Anggaran — daftar anggaran per kategori + progress bar + total budget (`src/app/(dashboard)/anggaran/page.tsx`)
- [x] Laporan & Wawasan — tren pemasukan/pengeluaran (recharts), ringkasan, tips (`src/app/(dashboard)/laporan/page.tsx`, `src/components/dashboard/laporan-client.tsx`)
- [x] Magic link `/web` — buat kode tautan Telegram, deep link ke bot (`src/app/web/page.tsx`)
- [x] Halaman `/pengaturan` (profil + koneksi Telegram) & `/bantuan` (panduan + FAQ) — sebelumnya link sidebar 404
- [x] Banner dashboard sadar status koneksi Telegram (belum terhubung → tombol Buat Kode Tautan)
- [x] Pesan bot `/start` menyertakan URL `/web`; email konfirmasi memakai `NEXT_PUBLIC_APP_URL` (bukan origin preview Vercel)
- [x] Layout dasbor diperbaiki: `flex h-dvh` (sidebar kiri + main scroll), top bar dihapus sesuai design reference; tombol Keluar dipindah ke footer sidebar
- [x] Server-only modules properly isolated — client components use Server Actions, not direct supabase queries
- [x] `npm run typecheck` & `npm run lint` & `npm run build` lolos (16 route)

### ⚡ Sprint 1 — Bot fast path & latency (selesai)
- [x] `createConfirmedTransaction` + refactor insert bersama `createPendingTransaction` (`src/lib/telegram/transactions.ts`)
- [x] Fast path di `handleMessage`: nominal eksplisit + tipe jelas + kategori rule (bukan "Lainnya") → langsung `confirmed`, tanpa AI & tanpa inline keyboard
- [x] Transaksi ambigu tetap lewat AI + preview keyboard (`pending`)
- [x] Kuota AI tidak terpakai untuk fast path
- [x] Pesan `/start` & `/help` diperbarui (transaksi jelas langsung disimpan)
- [x] Gemini client sudah singleton (`cached` instance) — tidak ada handshake berulang
- [x] `npm run typecheck` & `npm run lint` & `npm run build` lolos

### 🧩 Sprint 2 — CRUD Dompet, Kategori, Anggaran (selesai)
- [x] Server Actions: `src/actions/categories.ts`, `wallets.ts`, `budgets.ts` (Zod + RLS `user_id` filter + `revalidatePath`)
- [x] UI modal reusable: `src/components/ui/modal.tsx`, `confirm-delete-modal.tsx`
- [x] Dompet: tambah/edit/hapus, saldo menerima format `2jt` / `2.000.000` (`WalletManager`)
- [x] Kategori: tambah/edit/hapus, tipe pemasukan/pengeluaran, ikon otomatis (`CategoryManager`)
- [x] Anggaran: tambah/edit/hapus per bulan, upsert `(user_id, category_id, period_start)` (`BudgetManager`)
- [x] Anggaran cepat: “masukin 2 juta buat persiapan nikah” → parse nominal + label (`src/lib/parsers/budget.ts`), cocokkan kategori, jika belum ada tawarkan buat kategori + anggaran sekaligus
- [x] `/anggaran` hanya menampilkan periode bulan berjalan; label periode WIB
- [x] Uji DB nyata: insert/update/upsert/delete kategori–dompet–anggaran + RLS isolasi → lolos
- [x] `npm run typecheck` & `npm run lint` & `npm run build` lolos

### 🔗 Sprint 3 — Pindah akun Telegram + laporan di bot (selesai)
- [x] `unlinkTelegramAccount()` di `src/lib/telegram/accounts.ts` → `{ status: "unlinked", displayName }` / `{ status: "none" }`
- [x] Perintah bot `/putus` (alias `/unlink`) → lepas chat dari akun lama + langkah pindah akun
- [x] `LINK_TAKEN_MESSAGE` menjelaskan alur pindah: `/putus` → buat kode baru → `/start KODE`
- [x] Tombol **Putuskan Telegram** di `/pengaturan` (`src/actions/telegram.ts`, `src/components/pengaturan/telegram-disconnect.tsx`)
- [x] Halaman `/web`: hint `/putus` bila chat masih menempel di akun lain, tombol **Salin** berfungsi (`src/components/telegram/copy-code.tsx`), ikon pakai komponen `Icon`
- [x] `/ringkasan` → ringkasan bulan berjalan (pemasukan, pengeluaran, saldo, 3 kategori terbesar)
- [x] `/laporan [periode]` → laporan lengkap (semua kategori + status anggaran); periode `bulan_lalu`, `kemarin`, `2026-11`
- [x] `monthRange` + `previousMonthRange` + `parseMonthArgument` di `src/lib/utils/period.ts`
- [x] `loadMonthlyReport` (`src/lib/telegram/reports.ts`) — hanya transaksi `confirmed`, anggaran bulan berjalan
- [x] Salinan bantuan diperbarui: `/help`, `/start`, `/bantuan` (FAQ pindah akun + laporan), `/web`
- [x] `formatRupiahBalance` (`src/lib/utils/format.ts`) — saldo/sisa negatif kini tampil `-Rp …` (dashboard, laporan web, anggaran, pesan bot)
- [x] Uji DB nyata: user sementara + kategori/transaksi/anggaran → laporan bulan ini (5jt masuk, 70rb keluar, 3 transaksi, anggaran 25%), bulan lalu, transaksi `pending` diabaikan, unlink idempoten, relink ke akun lain berhasil
- [x] `npm run typecheck` & `npm run lint` & `npm run build` lolos

### 🔄 Next Up
- [ ] (Opsional) set SMTP untuk email konfirmasi massal
- [ ] Fase 4: Foto struk + Gemini Vision, daily AI limit, privacy policy, export data, delete account

---

## 📝 Keputusan Teknis

| # | Keputusan | Detail |
|---|-----------|--------|
| 1 | **Project status** | Baru total (template Next.js default) |
| 2 | **Database** | `supabase/schema.sql` manual di SQL Editor (bukan Prisma/CLI migration) |
| 3 | **Env/Secrets** | `.env.example` + `.env.local` (gitignored) |
| 4 | **Prioritas** | Fase 1: Fondasi (Repo, Next.js, Supabase, Auth, RLS, Deploy) |
| 5 | **Bahasa** | TypeScript strict |
| 6 | **State/Data** | SWR + Server Components |
| 7 | **Testing** | Ditunda ke fase polish |
| 8 | **Auth guard** | `src/proxy.ts` (Next 16 rename dari middleware) |
| 9 | **UI** | 100% custom, Material Symbols untuk ikon, tanpa library UI |
| 10 | **Package manager** | npm |

### Blocker / Perlu Input User

| # | Blocker | Status | Detail |
|---|---------|--------|--------|
| 1 | Supabase project & keys | ✅ Done | URL + anon + service role sudah di `.env.local`, REST 200 OK |
| 2 | Schema SQL dijalankan | ✅ Done | `transactions`, `categories`, `profiles`, dll. tersedia |
| 3 | Gemini API key | ✅ Done | Model `gemini-3.5-flash-lite`, uji respons JSON valid |
| 4 | Telegram bot | ✅ Done | Webhook aktif di `https://bersama-bot.vercel.app/api/telegram` |
| 5 | Vercel account | ⏳ Pending | Perlu connect repo GitHub (deploy sudah bisa dijalankan) |
| 6 | SMTP (opsional) | ⏳ Later | Hanya jika banyak pendaftar web |

---

## 🗄️ Catatan Database

- Semua tabel user punya kolom `user_id` + RLS `auth.uid() = user_id`.
- Trigger `handle_new_user()` membuat row `profiles` dan menyalin 11 kategori default saat signup.
- `processed_updates` sengaja **tanpa policy** → hanya service role.
- Realtime publication: `transactions`, `budgets`, `wallets`.
- Tipe uang memakai `bigint` (rupiah tanpa desimal).
- `supabase/schema.sql` sudah divalidasi di Postgres WASM (PGlite): 10 tabel, 35 policy, 7 trigger `updated_at`, trigger signup menghasilkan 11 kategori, dan uji RLS A/B (read/update/delete/profile) lolos. Tinggal dijalankan di project Supabase asli.

---

## 🎨 Catatan Desain

- Ikuti **persis** 6 design reference HTML di `design-refrence/*/code.html`.
- Warna/spacing/radius/tipografi dari `DESIGN.md` → `globals.css` `@theme`.
- Font: Plus Jakarta Sans (headline), Inter (body) via `next/font/google`.
- Ikon: Material Symbols Outlined (dimuat via `<link>` di root layout) + komponen `Icon`.
- Chat bubble radius: user `16px 16px 4px 16px`, assistant `4px 16px 16px 16px`.
- Shadow: `.ambient-shadow`, `.floating-shadow`, backdrop hero `.hero-backdrop`.

---

## 📂 Struktur yang Sudah Ada

```
src/
├── app/
│   ├── (auth)/
│   │   ├── layout.tsx
│   │   ├── login/page.tsx
│   │   └── register/page.tsx
│   ├── (dashboard)/
│   │   ├── layout.tsx
│   │   └── dashboard/page.tsx
│   ├── auth/callback/route.ts
│   ├── auth/confirm/route.ts
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx
├── actions/auth.ts
├── components/
│   ├── landing/*.tsx
│   ├── layout/dashboard-shell.tsx
│   └── ui/*.tsx
├── lib/
│   ├── auth.ts
│   ├── env.ts
│   ├── constants/categories.ts
│   ├── supabase/{client,server,admin,queries,proxy}.ts
│   └── utils/{cn,format}.ts
├── proxy.ts
└── types/database.ts
supabase/schema.sql
```

---

## 🚀 Perintah Berguna

```bash
npm run dev          # Development
npm run typecheck    # Type check
npm run lint         # Lint
npm run build        # Production build
npm run format       # Prettier
npm run test:isolation # Uji RLS 2 user (setelah schema dijalankan)
```

---

## 🔄 Handoff Notes

> **Untuk agent sesi berikutnya**: baca `AGENTS.md` + file ini. Lanjutkan dari **Next Up** di atas. Jalankan `npm run typecheck && npm run lint && npm run build` sebelum deploy. Update file ini di akhir sesi.

### Konteks Penting
- Supabase URL: `https://pcwmnixknxfklyyhfxsk.supabase.co` (detail key di `.env.local`).
- Bot username: `@BersamaFinanceBot`.
- `TELEGRAM_WEBHOOK_SECRET` sudah digenerate.
- Vercel belum terhubung.
- **Schema belum dijalankan** — REST `transactions` masih `PGRST205`. Ini langkah manual pertama user.
- Verifikasi RLS otomatis: `npm run test:isolation` (butuh schema + service role).
- Material Symbols dimuat via `<link>` di root layout (bukan `@import` CSS, karena Turbopack membuang import eksternal).

---

*File ini di-update oleh coding agent. Jangan edit manual kecuali menambah catatan konteks.*
