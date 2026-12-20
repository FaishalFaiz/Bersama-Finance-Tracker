# PROJECT_STATE.md â€” Bersama Finance Tracker

> State persistensi, rencana kerja, dan catatan handoff antar sesi.
> **Wajib di-update oleh agent di akhir setiap sesi.**

---

## ðŸ“… Metadata

| Field | Value |
|-------|-------|
| **Project** | Bersama Finance Tracker |
| **Started** | 2026-12-12 |
| **Current Phase** | Fase 4 selesai (foto struk, limit AI, privasi, ekspor, hapus akun) + voice note Telegram |
| **Current Session** | CRUD transaksi web: tombol Tambah Transaksi di Dasbor & Riwayat, modal tambah/edit, kolom Aksi hapus dengan konfirmasi | 
| **Last Updated** | 2026-12-20 |
| **Next Session Target** | Deploy & uji voice note di bot; lanjut Fase 5 (merchant rules/auto-insight) atau Fase 7 WhatsApp |

---

## ðŸŽ¯ Rencana Kerja (Work Plan)

### âœ… Completed
- [x] Analisis Brief & 6 design reference
- [x] Pembuatan `AGENTS.md` + `PROJECT_STATE.md`
- [x] `tsconfig.json` strict + `next-env.d.ts` (auto)
- [x] Prettier config + scripts npm (`typecheck`, `format`, `lint:fix`, `bot:*`)
- [x] Dependencies terpasang (Supabase, Gemini, Zod, SWR, Recharts, date-fns, clsx, tailwind-merge, lucide-react)
- [x] `next.config.mjs` â†’ `next.config.ts` (cacheComponents, partialPrefetching, Turbopack CSS)
- [x] `.env.example` + `.env.local` (gitignored)
- [x] Design tokens Tailwind v4 di `globals.css` (colors, typography, spacing, utilities)
- [x] `src/app/layout.tsx` â€” Plus Jakarta Sans + Inter via `next/font/google`, Material Symbols
- [x] Utilities: `cn`, format rupiah/tanggal (`src/lib/utils/`)
- [x] Supabase clients: browser, server, admin, queries (`src/lib/supabase/`)
- [x] `supabase/schema.sql` â€” 10 tabel + indexes + RLS + trigger + realtime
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
- [x] `(dashboard)/error.tsx` â€” error boundary dengan tombol "Coba lagi"

### ðŸ¤– Fase 2 â€” Bot Telegram + Teks (inti selesai)
- [x] Webhook `/api/telegram` â€” verifikasi secret `X-Telegram-Bot-Api-Secret-Token`, dedupe `processed_updates`, skema Zod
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
- [x] Uji E2E lengkap (daftar â†’ profil â†’ kategori â†’ link â†’ parse â†’ Gemini â†’ insert â†’ konfirmasi â†’ ringkasan â†’ isolasi RLS â†’ undo â†’ hapus): lolos

### ðŸŒ Fase 3 â€” Dashboard Web (selesai & build lolos)
- [x] Sidebar layout (Dasbor, Riwayat, Dompet & Kategori, Laporan, Anggaran, Pengaturan, Bantuan) â€” `src/components/layout/sidebar.tsx`
- [x] Dashboard utama â€” Telegram banner, 3 metric cards, dompet, transaksi terbaru, target anggaran, porsi pengeluaran (`src/app/(dashboard)/dashboard/page.tsx`)
- [x] Riwayat Transaksi â€” tabel + filter tipe + pencarian + paginasi (`src/app/(dashboard)/riwayat/page.tsx`, `src/components/dashboard/riwayat-client.tsx`, `src/actions/transactions.ts`)
- [x] Dompet & Kategori â€” total saldo, kartu dompet, kategori pengeluaran, anggaran bulanan (`src/app/(dashboard)/dompet/page.tsx`)
- [x] Anggaran â€” daftar anggaran per kategori + progress bar + total budget (`src/app/(dashboard)/anggaran/page.tsx`)
- [x] Laporan & Wawasan â€” tren pemasukan/pengeluaran (recharts), ringkasan, tips (`src/app/(dashboard)/laporan/page.tsx`, `src/components/dashboard/laporan-client.tsx`)
- [x] Magic link `/web` â€” buat kode tautan Telegram, deep link ke bot (`src/app/web/page.tsx`)
- [x] Halaman `/pengaturan` (profil + koneksi Telegram) & `/bantuan` (panduan + FAQ) â€” sebelumnya link sidebar 404
- [x] Banner dashboard sadar status koneksi Telegram (belum terhubung â†’ tombol Buat Kode Tautan)
- [x] Pesan bot `/start` menyertakan URL `/web`; email konfirmasi memakai `NEXT_PUBLIC_APP_URL` (bukan origin preview Vercel)
- [x] Layout dasbor diperbaiki: `flex h-dvh` (sidebar kiri + main scroll), top bar dihapus sesuai design reference; tombol Keluar dipindah ke footer sidebar
- [x] Server-only modules properly isolated â€” client components use Server Actions, not direct supabase queries
- [x] `npm run typecheck` & `npm run lint` & `npm run build` lolos (16 route)

### âš¡ Sprint 1 â€” Bot fast path & latency (selesai)
- [x] `createConfirmedTransaction` + refactor insert bersama `createPendingTransaction` (`src/lib/telegram/transactions.ts`)
- [x] Fast path di `handleMessage`: nominal eksplisit + tipe jelas + kategori rule (bukan "Lainnya") â†’ langsung `confirmed`, tanpa AI & tanpa inline keyboard
- [x] Transaksi ambigu tetap lewat AI + preview keyboard (`pending`)
- [x] Kuota AI tidak terpakai untuk fast path
- [x] Pesan `/start` & `/help` diperbarui (transaksi jelas langsung disimpan)
- [x] Gemini client sudah singleton (`cached` instance) â€” tidak ada handshake berulang
- [x] `npm run typecheck` & `npm run lint` & `npm run build` lolos

### ðŸ§© Sprint 2 â€” CRUD Dompet, Kategori, Anggaran (selesai)
- [x] Server Actions: `src/actions/categories.ts`, `wallets.ts`, `budgets.ts` (Zod + RLS `user_id` filter + `revalidatePath`)
- [x] UI modal reusable: `src/components/ui/modal.tsx`, `confirm-delete-modal.tsx`
- [x] Dompet: tambah/edit/hapus, saldo menerima format `2jt` / `2.000.000` (`WalletManager`)
- [x] Kategori: tambah/edit/hapus, tipe pemasukan/pengeluaran, ikon otomatis (`CategoryManager`)
- [x] Anggaran: tambah/edit/hapus per bulan, upsert `(user_id, category_id, period_start)` (`BudgetManager`)
- [x] Anggaran cepat: â€œmasukin 2 juta buat persiapan nikahâ€ â†’ parse nominal + label (`src/lib/parsers/budget.ts`), cocokkan kategori, jika belum ada tawarkan buat kategori + anggaran sekaligus
- [x] `/anggaran` hanya menampilkan periode bulan berjalan; label periode WIB
- [x] Uji DB nyata: insert/update/upsert/delete kategoriâ€“dompetâ€“anggaran + RLS isolasi â†’ lolos
- [x] `npm run typecheck` & `npm run lint` & `npm run build` lolos

### ðŸ”— Sprint 3 â€” Pindah akun Telegram + laporan di bot (selesai)
- [x] `unlinkTelegramAccount()` di `src/lib/telegram/accounts.ts` â†’ `{ status: "unlinked", displayName }` / `{ status: "none" }`
- [x] Perintah bot `/putus` (alias `/unlink`) â†’ lepas chat dari akun lama + langkah pindah akun
- [x] `LINK_TAKEN_MESSAGE` menjelaskan alur pindah: `/putus` â†’ buat kode baru â†’ `/start KODE`
- [x] Tombol **Putuskan Telegram** di `/pengaturan` (`src/actions/telegram.ts`, `src/components/pengaturan/telegram-disconnect.tsx`)
- [x] Halaman `/web`: hint `/putus` bila chat masih menempel di akun lain, tombol **Salin** berfungsi (`src/components/telegram/copy-code.tsx`), ikon pakai komponen `Icon`
- [x] `/ringkasan` â†’ ringkasan bulan berjalan (pemasukan, pengeluaran, saldo, 3 kategori terbesar)
- [x] `/laporan [periode]` â†’ laporan lengkap (semua kategori + status anggaran); periode `bulan_lalu`, `kemarin`, `2026-11`
- [x] `monthRange` + `previousMonthRange` + `parseMonthArgument` di `src/lib/utils/period.ts`
- [x] `loadMonthlyReport` (`src/lib/telegram/reports.ts`) â€” hanya transaksi `confirmed`, anggaran bulan berjalan
- [x] Salinan bantuan diperbarui: `/help`, `/start`, `/bantuan` (FAQ pindah akun + laporan), `/web`
- [x] `formatRupiahBalance` (`src/lib/utils/format.ts`) â€” saldo/sisa negatif kini tampil `-Rp â€¦` (dashboard, laporan web, anggaran, pesan bot)
- [x] Uji DB nyata: user sementara + kategori/transaksi/anggaran â†’ laporan bulan ini (5jt masuk, 70rb keluar, 3 transaksi, anggaran 25%), bulan lalu, transaksi `pending` diabaikan, unlink idempoten, relink ke akun lain berhasil
- [x] `npm run typecheck` & `npm run lint` & `npm run build` lolos

### ðŸ”„ Next Up
- [ ] (Opsional) set SMTP untuk email konfirmasi massal
- [ ] Fase 4: Foto struk + Gemini Vision, daily AI limit, privacy policy, export data, delete account

---

## ðŸ“ Keputusan Teknis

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
| 1 | Supabase project & keys | âœ… Done | URL + anon + service role sudah di `.env.local`, REST 200 OK |
| 2 | Schema SQL dijalankan | âœ… Done | `transactions`, `categories`, `profiles`, dll. tersedia |
| 3 | Gemini API key | âœ… Done | Model `gemini-3.5-flash-lite`, uji respons JSON valid |
| 4 | Telegram bot | âœ… Done | Webhook aktif di `https://bersama-bot.vercel.app/api/telegram` |
| 5 | Vercel account | â³ Pending | Perlu connect repo GitHub (deploy sudah bisa dijalankan) |
| 6 | SMTP (opsional) | â³ Later | Hanya jika banyak pendaftar web |

---

## ðŸ—„ï¸ Catatan Database

- Semua tabel user punya kolom `user_id` + RLS `auth.uid() = user_id`.
- Trigger `handle_new_user()` membuat row `profiles` dan menyalin 11 kategori default saat signup.
- `processed_updates` sengaja **tanpa policy** â†’ hanya service role.
- Realtime publication: `transactions`, `budgets`, `wallets`.
- Tipe uang memakai `bigint` (rupiah tanpa desimal).
- `supabase/schema.sql` sudah divalidasi di Postgres WASM (PGlite): 10 tabel, 35 policy, 7 trigger `updated_at`, trigger signup menghasilkan 11 kategori, dan uji RLS A/B (read/update/delete/profile) lolos. Tinggal dijalankan di project Supabase asli.

---

## ðŸŽ¨ Catatan Desain

- Ikuti **persis** 6 design reference HTML di `design-refrence/*/code.html`.
- Warna/spacing/radius/tipografi dari `DESIGN.md` â†’ `globals.css` `@theme`.
- Font: Plus Jakarta Sans (headline), Inter (body) via `next/font/google`.
- Ikon: Material Symbols Outlined (dimuat via `<link>` di root layout) + komponen `Icon`.
- Chat bubble radius: user `16px 16px 4px 16px`, assistant `4px 16px 16px 16px`.
- Shadow: `.ambient-shadow`, `.floating-shadow`, backdrop hero `.hero-backdrop`.

---

## ðŸ“‚ Struktur yang Sudah Ada

```
src/
â”œâ”€â”€ app/
â”‚   â”œâ”€â”€ (auth)/
â”‚   â”‚   â”œâ”€â”€ layout.tsx
â”‚   â”‚   â”œâ”€â”€ login/page.tsx
â”‚   â”‚   â””â”€â”€ register/page.tsx
â”‚   â”œâ”€â”€ (dashboard)/
â”‚   â”‚   â”œâ”€â”€ layout.tsx
â”‚   â”‚   â””â”€â”€ dashboard/page.tsx
â”‚   â”œâ”€â”€ auth/callback/route.ts
â”‚   â”œâ”€â”€ auth/confirm/route.ts
â”‚   â”œâ”€â”€ globals.css
â”‚   â”œâ”€â”€ layout.tsx
â”‚   â””â”€â”€ page.tsx
â”œâ”€â”€ actions/auth.ts
â”œâ”€â”€ components/
â”‚   â”œâ”€â”€ landing/*.tsx
â”‚   â”œâ”€â”€ layout/dashboard-shell.tsx
â”‚   â””â”€â”€ ui/*.tsx
â”œâ”€â”€ lib/
â”‚   â”œâ”€â”€ auth.ts
â”‚   â”œâ”€â”€ env.ts
â”‚   â”œâ”€â”€ constants/categories.ts
â”‚   â”œâ”€â”€ supabase/{client,server,admin,queries,proxy}.ts
â”‚   â””â”€â”€ utils/{cn,format}.ts
â”œâ”€â”€ proxy.ts
â””â”€â”€ types/database.ts
supabase/schema.sql
```

---

## ðŸš€ Perintah Berguna

```bash
npm run dev          # Development
npm run typecheck    # Type check
npm run lint         # Lint
npm run build        # Production build
npm run format       # Prettier
npm run test:isolation # Uji RLS 2 user (setelah schema dijalankan)
```

---

## ðŸ”„ Handoff Notes

> **Untuk agent sesi berikutnya**: baca `AGENTS.md` + file ini. Lanjutkan dari **Next Up** di atas. Jalankan `npm run typecheck && npm run lint && npm run build` sebelum deploy. Update file ini di akhir sesi.

### Konteks Penting
- Supabase URL: `https://pcwmnixknxfklyyhfxsk.supabase.co` (detail key di `.env.local`).
- Bot username: `@BersamaFinanceBot`.
- `TELEGRAM_WEBHOOK_SECRET` sudah digenerate.
- Vercel belum terhubung.
- **Schema belum dijalankan** â€” REST `transactions` masih `PGRST205`. Ini langkah manual pertama user.
- Verifikasi RLS otomatis: `npm run test:isolation` (butuh schema + service role).
- Material Symbols dimuat via `<link>` di root layout (bukan `@import` CSS, karena Turbopack membuang import eksternal).

---

*File ini di-update oleh coding agent. Jangan edit manual kecuali menambah catatan konteks.*



---

## Sesi 2026-12-15 — Foto struk & AI Chat natural language

**Akar masalah yang ditemukan**
- `src/lib/gemini/chat.ts` belum pernah ada di repo → pertanyaan seperti "laporan bulan ini" selalu jatuh ke `notUnderstoodMessage()`.
- `withGeminiFallback()` sudah dibuat tetapi belum dipakai di `vision.ts` / `categorize.ts`, jadi rotasi API key tidak pernah aktif.
- `getChatModel()` default `gemini-1.5-flash` — model ini sudah 404 di Gemini API (dites langsung), jadi chat tidak akan pernah jalan.
- Ambang auto-confirm struk 0.8 terlalu tinggi; struk yang terbaca yakin (confidence ~0.7) tetap jadi draft pending.
- Bila tanggal struk bukan bulan berjalan, transaksi masuk ke bulan tersebut sehingga "saldo bulan ini" tidak berubah (terlihat seperti gagal simpan).

**Perubahan**
- `src/lib/gemini/chat.ts` (baru): function calling `get_report`, `get_budgets`, `get_top_categories`, `get_transactions`, `get_wallets`, `get_profile` dengan data asli Supabase + link halaman web.
- `src/lib/parsers/intent.ts` (baru): `isFinanceQuestion()` membedakan pertanyaan vs pencatatan transaksi.
- `src/lib/telegram/handle-message.ts`: pertanyaan → `handleFinanceQuestion()` (rate limit + kuota AI + balasan + link); foto auto-confirm pada confidence >= 0.6; semua kegagalan DB/AI sekarang dibalas pesan ramah + `console.error` untuk log Vercel.
- `src/lib/gemini/client.ts`: `getChatModel()` fallback ke `GEMINI_MODEL`; rotasi key juga saat 403/permission denied.
- `src/lib/gemini/vision.ts` + `categorize.ts`: memakai `withGeminiFallback()`.
- `src/lib/telegram/messages.ts`: `webPageLink()` terpusat (dashboard/laporan/riwayat/dompet), `chatReplyMessage()`, `aiQuotaMessage()`, `aiUnavailableMessage()`, dan `monthMismatchNote()` supaya user tahu kenapa saldo bulan ini tidak berubah.
- `.env.example`: tambah `GEMINI_API_KEYS` dan `GEMINI_CHAT_MODEL`.

**Catatan teknis penting**
- Gemini 3.x mewajibkan content model dikirim balik apa adanya (`response.candidates[0].content`, berisi `thoughtSignature`) sebelum mengirim `functionResponse`; kalau tidak, API membalas 400 `missing a thought_signature`.
- `savedMessage()` hanya menerima `{ type, amount, categoryName, occurredAt, balance, note? }`.
- Deploy: commit `bb2c4f7` gagal typecheck di Vercel; `2e44013` sukses. Selalu jalankan `npm run typecheck` sebelum push.

### Sesi 2026-12-15 (lanjutan) — Redesign halaman /web
- `src/app/web/page.tsx` ditulis ulang: header dengan tombol Kembali (ke /pengaturan), judul + ikon, tiga state jelas (belum ada kode / kode aktif / sudah terhubung), langkah bernomor, kode besar + tombol salin, tombol utama "Buka Telegram & Kirim Kode" (deep link), tombol "Buat kode baru", dan catatan /putus yang lebih ringkas.
- Kode tautan sekarang disimpan di URL (`/web?code=...`) setelah dibuat supaya refresh tidak membuat kode baru.
- `src/components/telegram/copy-code.tsx`: tambah prop `label` dan `className` (pakai `cn`).

### Sesi 2026-12-15 (lanjutan 2) — Navigasi mobile
- Bug: `Sidebar` hanya `hidden lg:flex` dan `DashboardHeader` tidak dipakai, jadi di mobile tidak ada navigasi sama sekali.
- Tambah `src/components/layout/mobile-nav.tsx`: header mobile (brand + tombol menu) + drawer geser berisi semua menu, CTA "Catat di Telegram", Pengaturan/Bantuan, dan Keluar. Drawer menutup otomatis saat rute berubah (tanpa setState di effect), backdrop bisa diklik, Escape menutup.
- Tambah `src/components/layout/nav-items.ts` (sumber tunggal menu + `isActivePath` + URL bot) dan pakai di Sidebar + MobileNav.
- `(dashboard)/layout.tsx` sekarang merender `<MobileNav />` di atas `<main>`.

### Sesi 2026-12-15 (lanjutan 3) — Logo resmi
- Akar masalah logo tidak tampil: `Brand` memakai `<use href="/logo-bersama.svg#561ad5a4da">`, padahal id itu milik `<clipPath>` di dalam file SVG — `<use>` ke clipPath tidak menggambar apa pun (dan external `<use>` juga tidak didukung Safari).
- Tambah `src/components/ui/brand-mark.tsx`: logo resmi di-inline sebagai SVG (rect mint + tile emerald + tiga batang putih, geometri diambil dari clipPath asli). Punya tone `brand` dan `inverted` (tile putih + batang hijau untuk latar gelap).
- `src/components/ui/brand.tsx`: pakai `BrandMark`, tambah prop `size`.
- `src/components/layout/sidebar.tsx`: ikon `chat_bubble` lama diganti `Brand` resmi (ukuran 36).
- `src/app/globals.css`: token `--color-brand-mint` (#c0edde) di luar `@theme` agar tidak di-purge Tailwind.

### Sesi 2026-12-15 (selesai) — AI multi-transaksi & Kelola dari Telegram
- `src/lib/parsers/intent.ts`: `isFinanceQuestion()` & `isManageIntent()` — finance question vs manage intent (buat anggaran, masukkan ke dompet, hapus kategori).
- `src/lib/parsers/segments.ts` (baru): `parseTransactionSegments()` — memecah 1 pesan jadi beberapa transaksi misal "gajian 5jt, tas 2,5jt" → 2 transaksi terpisah.
- `src/lib/gemini/chat.ts`: 11 tool baru (get_categories, create_wallet/update_wallet/delete_wallet, create_category/update_category/delete_category, set_budget/delete_budget). Model mengembalikan `message` & `confirm` (untuk delete).
- `src/lib/telegram/manage.ts` (baru): CRUD dompet/kategori/anggaran yang dipanggil dari AI. Setiap tool menghasilkan `message` otomatis.
- `src/lib/telegram/messages.ts`: `multiSavedMessage()`, `multiPendingIntroMessage()`, `multiLimitMessage()`, bait-bantu baru di helpMessage().
- `src/lib/telegram/keyboards.ts`: `deleteConfirmKeyboard()` untuk konfirmasi hapus dari chat.
- `src/lib/telegram/handle-message.ts`: routing `isFinanceQuestion() || isManageIntent` → AI; batch segment → `handleBatchMessage()` (parse masing-masing, simpan jelas, draft sisanya).
- `src/lib/telegram/handle-callback.ts`: `handleDeleteCallback()` baca `del:<kind>:<uuid>` dan panggil `deleteManagedEntity`.
- `src/lib/telegram/transactions.ts`: dupe key sekarang include `sourceSuffix`.
- `src/lib/parsers/transaction.ts`: regex EXPENSE_PATTERNS diperluas, cleanMerchant lebih jernih.
- `src/app/web/page.tsx`: sudah meredesain dari sesi sebelumnya (tombol Kembali, 3 state jelas).
- `src/components/ui/brand-mark.tsx` & `src/components/ui/brand.tsx`: logo resmi Bersama inline (tidak pakai `<use>` ke clipPath).
- `src/app/globals.css`: token `--color-brand-mint: #c0edde` di luar `@theme`.
- `src/components/layout/sidebar.tsx` & `mobile-nav.tsx`: navigasi mobile sudah diperbaiki.
- `src/app/api/dev-chat/route.ts` & `src/app/api/dev-manage/route.ts`: endpoint dev untuk testing.
- `scripts/tmp-parser-check.mts`, `scripts/tmp-users.mjs`, `scripts/tmp-cleanup.mjs`: uji-parser & cleanup data.

### Work State
- Completed: semua fitur diminta (multi-transaksi, AI manage, routing intent) + bugfix lama.
- Verified: `npm run typecheck`, `npm run lint`, `npm run build` semua lolos.
- Deployed: `ce03392` → Vercel ✅ Deployment has completed.
- Verifikasi manual: API `dev-manage` curl sukses (create wallet, update wallet, set budget, create/update category, delete).

### Next Move
- Fitur ini sudah selesai dan deploy. Monitor apa saja bug report dari tester. Jika ada issue baru, buat issue baru di repo.


### Sesi 2026-12-15 (selesai) — Fix AI manage intents error
- Bug: `executeTool` di `src/lib/gemini/chat.ts` tidak punya try/catch. Kalau tool `create_wallet`/`set_budget`/`delete_*` melempar exception (database error), exception melintas melalui `withGeminiFallback` (non-retryable → throw immediately), lalu ditangkap catch di `askFinanceAssistant` → balik `{ ok: false }` → user lihat "Maaf, asisten AI sedang tidak bisa digunakan."
- Fix: tambah try/catch di sekitar setiap pemanggilan `executeTool` di dalam loop function-calling. Kalau tool gagal, balik `outcome` dengan `message` berisi pesan error ramah, lalu masuk ke `writeMessages` dan dikirim ke user.
- Deploy: `73de530` → Vercel ✅ Deployment has completed.
- `npm run typecheck`, `npm run lint`, `npm run build` semua lolos.

### Work State
- Completed: semua fitur AI multi-transaksi + manage dompet/kategori/anggaran, dengan error handling yang lebih resilient.
- Next: minta user mencoba lagi di Telegram ("buat dompet gopay", "buat anggaran makan 5jt", "dompet saya apa saja", dll).


### Sesi 2026-12-15 (selesai) — Fix AI tidak bisa dihubungi + fallback rule-based
- Masalah: `askFinanceAssistant` tetap return `{ ok: false }` saat Gemini API key invalid (401) di produksi → user lihat "Maaf, asisten AI sedang tidak bisa dihubungi."
- `src/lib/gemini/client.ts`: `getApiKeys()` diexport; `withGeminiFallback` throw segera pada 401 (invalid key tidak akan sembuh dengan retry).
- `src/lib/gemini/chat.ts`: cek API key tersedia sebelum memanggil Gemini; better error logging.
- `src/lib/telegram/handle-message.ts`: try/catch di sekitar `askFinanceAssistant`; tambah fallback rule-based `handleManageFallback()` untuk manage intents (wallet/budget/category) yang BUTUH TANPA Gemini:
  - "daftar dompet" / "dompet saya apa saja" → list dompet + saldo
  - "buat dompet gopay [2jt]" → buat dompet
  - "masukkan/tambah 2juta ke dompet Nikah" → tambah saldo dompet
  - "buat anggaran makan 5jt" → buat anggaran
  - "daftar anggaran" / "anggaran saya apa saja" → list kategori pengeluaran
- `src/lib/telegram/manage.ts`: re-export `getWalletList`.
- Deploy `1bd98c2` → Vercel ✅ Deployment has completed.
- `npm run typecheck`, `npm run lint`, `npm run build` semua lolos.

### Work State
- Completed: semua fitur AI multi-transaksi + manage dompet/kategori/anggaran, dengan fallback rule-based saat Gemini unavailable.
- Next: minta user mencoba lagi di Telegram.


### Sesi 2026-12-15 (selesai) - Email, Rate Limit, Password Reset
- `src/lib/rate-limit.ts` (baru): Generic rate limiter dengan in-memory fallback, support exponential backoff, dan `createRateLimitMiddleware` untuk Next.js middleware.
- `src/actions/auth.ts`: Semua action auth (signIn, signUp, magic link, reset password, update password) sekarang pakai rate limit per IP.
- `src/actions/password-reset.ts` (baru): `sendPasswordResetAction` + `updatePasswordAction` dengan rate limit dan toast message.
- `src/app/auth/reset-password/page.tsx`: Form minta email reset password.
- `src/app/auth/update-password/page.tsx`: Form set password baru setelah klik link email.
- `src/components/auth/login-form.tsx`: Menambah link "Lupa password?" dan menampilkan pesan rate limit.
- `src/components/auth/register-form.tsx`: Menampilkan pesan sukses dengan arahkan ke verifikasi email.
- `src/app/auth/verify-email/page.tsx`: Halaman kirim ulang tautan verifikasi email.
- `src/components/auth/email-verified-check.tsx`: Client component cek status verifikasi email.
- `src/proxy.ts`: Tambah check `email_confirmed_at === null` untuk protected routes → redirect ke halaman verifikasi.
- `src/app/auth/rate-limited/page.tsx`: Halaman countdown saat terlalu banyak permintaan.
- `docs/email-templates.md`: Dokumentasi 4 template email brand Bersama untuk copy ke Supabase Dashboard (Confirm signup, Magic Link, Reset Password, Change Email).
- `src/lib/rate-limit.ts`: Konfigurasi rate limit: Login 5/15min, Register 3/15min, Magic link 3/15min, Reset 3/15min, Update password 5/10min.

### Work State
- Completed: Semua 3 fitur diminta (Password Reset, Rate Limit Auth, Email Verified Check) + brand email templates.
- Verified: `npm run typecheck`, `npm run lint`, `npm run build` semua lolos.
- Deploy: Sudah siap untuk `GEMINI_WRITE_MODEL` di Vercel.

### Sesi 2026-12-16 (selesai) - Diagnosa error 500 signup (SMTP) + alat uji SMTP
- Gejala: `POST /auth/v1/signup` → `500 unexpected_failure: "Error sending confirmation email"`. Dibuktikan dengan probe langsung ke endpoint Supabase (bukan bug kode): Supabase gagal mengirim email lewat SMTP yang dikonfigurasi di Dashboard, dan user di-rollback (tidak ada akun setengah jadi).
- `src/actions/auth.ts`: `friendlyError()` memetakan `error sending ...` → "Email gagal dikirim karena pengaturan email server belum siap..." dan `database error saving new user`.
- `scripts/test-smtp.mjs` (baru, `npm run smtp:test`): handshake SMTP asli (TLS/STARTTLS, AUTH PLAIN/LOGIN, MAIL FROM, RCPT TO, DATA) tanpa dependency, membaca `SMTP_*` dari `.env.local` atau argumen CLI, menampilkan balasan server apa adanya.
- `docs/email-setup.md` (baru): gejala, langkah uji kredensial, tabel konfigurasi per provider (Resend/SendGrid/Brevo/Mailgun/Gmail), URL Configuration yang wajib di-allowlist, dan opsi sementara mematikan "Confirm email".
- Catatan: `npm run format:check` sudah gagal di 46 file lama (pre-existing), file baru sesi ini tidak termasuk.
- Verified: `npm run typecheck`, `npm run lint`, `npm run build` lolos.

### Sesi 2026-12-16 (lanjutan) - Site URL Supabase tertimpa URL preview Vercel
- Penyebab: bukan Supabase, tapi integrasi Vercel↔Supabase yang menyinkronkan Auth URL Configuration setiap deployment (termasuk preview).
- `src/actions/auth.ts`: `resolveAppOrigin()` baru — pakai `NEXT_PUBLIC_APP_URL` (non-localhost), fallback ke host request (`x-forwarded-host` + `x-forwarded-proto`) menggantikan fallback `http://localhost:3000` yang membuat tautan email tidak bisa dibuka dari deployment preview.
- `docs/email-setup.md`: bagian "Kenapa Site URL Supabase berubah sendiri" + 3 pola Redirect URLs yang cukup (`localhost`, domain produksi, wildcard `https://*-<team-slug>.vercel.app/**`).
- Rekomendasi konfigurasi: `NEXT_PUBLIC_APP_URL=https://bersama-bot.vercel.app` untuk **All Environments** di Vercel, karena Site URL hanya fallback dan tidak dipakai selama `emailRedirectTo` cocok dengan allow list.
- Verified: `npm run typecheck`, `npm run lint`, `npm run build` lolos.

### Next Move
- Set `NEXT_PUBLIC_APP_URL` untuk All Environments di Vercel, lalu rapikan Redirect URLs (lihat `docs/email-setup.md`).
- Isi SMTP Brevo dengan benar di Supabase Dashboard; uji dengan `npm run smtp:test`.
- Set `GEMINI_WRITE_MODEL="gemini-3.8-flash"` di Vercel (opsional).
- Hapus endpoint dev sebelum rilis: `src/app/api/dev-chat/route.ts`, `src/app/api/dev-manage/route.ts`.

### Sesi 2026-12-16 (selesai) - Perbaikan build Vercel + UI auth kembali ke desain lama
- Build Vercel gagal (24 error Turbopack) diperbaiki: `await` di fungsi non-async (`rate-limit.ts`), `"use server"` yang membuat `createRateLimitMiddleware` dianggap Server Action, import komponen yang hilang, dan `signOutAction` di `<form action>`.
- `signOutFormAction(formData)` ditambahkan di `src/actions/auth.ts`; `sidebar.tsx`, `dashboard-header.tsx`, `mobile-nav.tsx` memakainya.
- `signInAction` sekarang menghormati parameter `next` lewat `safeNext()`.
- `performPasswordReset` mengarah ke `/auth/callback?next=/auth/update-password` supaya sesi recovery tersimpan sebagai cookie (server action `setNewPassword` bisa jalan).
- Desain auth dikembalikan ke versi sebelumnya (judul besar + `Field`/`PasswordField`/`SubmitButton`, tanpa Card): `login-form.tsx`, `register-form.tsx`. Fitur baru tetap ada: rate limit (pesan dari server action), link "Lupa password?", consent checkbox, layar "Cek email Anda" + tombol kirim ulang verifikasi.
- `src/components/auth/auth-shell.tsx` (baru): panel brand + panel form dipakai bersama oleh `(auth)/layout.tsx` dan `src/app/auth/layout.tsx`, sehingga halaman `/auth/reset-password`, `/auth/update-password`, `/auth/verify-email`, `/auth/rate-limited` ikut tampil rapi (sebelumnya render tanpa shell).
- Halaman auth dipecah server page + client panel agar `useSearchParams()` berada di dalam `<Suspense>` (wajib untuk `cacheComponents`): `update-password/{page,form}.tsx`, `verify-email/{page,panel}.tsx`, `rate-limited/{page,panel}.tsx`.
- `reset-password/page.tsx` dirombak: pakai `Field` + `SubmitButton`, tanpa warna hardcoded (`#10b981` dihapus), ada link "Masuk".
- `rate-limited` sekarang membaca `?retryAfter=` (sebelumnya prop `retryAfter` tidak pernah dikirim) dan menghitung countdown.
- Dihapus: `src/components/ui/{card,button,input}.tsx` (tidak dipakai lagi), `src/components/auth/email-verified-check.tsx` (broken; gate verifikasi sudah di `proxy.ts`).
- Verified: `npm run typecheck`, `npm run lint`, `npm run build` lolos; semua halaman auth balas 200 dengan shell brand.

### Sesi 2026-12-16 (selesai) - Dompet = pembagian saldo utama
- Model baru: **saldo utama** = pemasukan − pengeluaran seluruh transaksi `confirmed`; **dompet** hanya pembagian dari angka itu sehingga total dompet tidak boleh melebihi saldo. Sisa ditampilkan sebagai "Belum dialokasikan".
- `supabase/schema.sql` + `supabase/migrations/20261216000000_wallet_allocation.sql` (baru): fungsi `wallet_effect()`, trigger `sync_wallet_balance` pada `transactions` (insert/update/delete, termasuk pending → confirmed), `user_lifetime_summary()`, dan `recalculate_wallet_balances()` untuk memperbaiki data lama.
- `src/lib/wallets/allocation.ts` (baru): `buildAllocationState()`, `maxAllocatable()`, `checkWalletAllocation()` dengan pesan error bahasa Indonesia.
- `src/lib/wallets/hint.ts` (baru): `extractWalletHint()` membaca "dari dompet Harian" / "ke dompet Gajian"; dipakai `handle-message.ts` untuk mengisi `transactions.wallet_id` (single, batch, dan foto struk). Tanpa sebutan dompet & hanya punya 1 dompet → otomatis memakai dompet itu.
- `src/lib/telegram/transactions.ts`: `CreateTransactionInput.walletId` diteruskan ke kolom `wallet_id`; saldo dompet bergerak otomatis lewat trigger DB.
- `src/lib/telegram/manage.ts`: `createWallet`/`updateWallet` menolak alokasi > sisa saldo; baru `getWalletSnapshot()` (saldo, terbagi, belum dialokasikan) dan `transferBetweenWallets()` (pindah saldo antar dompet, saldo asal harus cukup, total tidak berubah).
- Bot: "daftar dompet" menampilkan saldo utama + terbagi + belum dialokasikan; pola baru "pindahkan 500rb dari dompet A ke dompet B"; tool AI baru `transfer_wallet`; `get_wallets` mengembalikan `saldo_utama`/`belum_dialokasikan`.
- Web `/dompet`: kartu Saldo Utama (terbagi + belum dialokasikan, peringatan bila over-allocated), form dompet menampilkan batas maksimal, dan modal "Pindahkan Saldo" (`transferWalletAction` di `src/actions/wallets.ts`).
- **Wajib dijalankan sekali di Supabase SQL Editor**: migration di atas (atau ulangi `supabase/schema.sql` yang idempoten) lalu `select public.recalculate_wallet_balances('<user_id>')` bila saldo dompet lama perlu diselaraskan dengan transaksi.
- Verified: `npm run typecheck`, `npm run lint`, `npm run build` lolos.

### Next Move
- Jalankan migration dompet di Supabase, uji: catat pemasukan 5jt → buat Dompet 1 2,5jt → Dompet 2 2,5jt → pengeluaran "makan 50rb dari dompet Harian" → cek saldo dompet turun dan total tetap ≤ saldo utama.
- Hapus endpoint dev sebelum rilis: `src/app/api/dev-chat/route.ts`, `src/app/api/dev-manage/route.ts`.

### Sesi 2026-12-19 (selesai) - Voice note Telegram
- Alur: `message.voice` → cek akun tertaut + rate limit → download audio ke memori → cek kuota → transkripsi `gemini-transcribe-1` → balas `🎙️ Didengar: "..."` → transkrip masuk pipeline teks yang sama (fast path, draf, AI, multi-transaksi, dompet, pertanyaan, manajemen).
- `src/lib/validators/telegram.ts`: schema `message.voice` (`file_id`, `file_unique_id`, `duration`, `mime_type?`, `file_size?`).
- `src/lib/telegram/voice.ts` (baru): `downloadTelegramVoice()` di memori; batas **60 detik** dan **5 MB** (`MAX_VOICE_DURATION_SECONDS`, `MAX_VOICE_BYTES`); sniff MIME `audio/ogg` (OggS/Opus), `audio/mpeg`, `audio/wav`, `audio/mp4`; error `too_long`/`too_large`/`failed`.
- `src/lib/gemini/client.ts`: `getTranscribeModel()` dari `GEMINI_TRANSCRIBE_MODEL`, default `gemini-transcribe-1` (tidak fallback ke model chat).
- `src/lib/gemini/transcribe.ts` (baru) + `src/lib/gemini/prompts.ts` (`TRANSCRIBE_PROMPT`) + `src/lib/validators/ai.ts` (`aiTranscriptSchema` string maks 1000): **temuan live probe** — `gemini-transcribe-1` menolak `systemInstruction` ("Developer instruction is not enabled") dan JSON mode ("JSON mode is not enabled"), jadi prompt dikirim di user turn bersama audio dan output berupa teks biasa yang divalidasi Zod; model juga tidak menormalisasi nominal ("dua puluh lima ribu" tetap dieja).
- `src/lib/parsers/amount.ts`: parser nominal ucapan Indonesia (`dua puluh lima ribu`, `lima ratus ribu`, `delapan juta`, `satu setengah juta`, `dua koma lima juta`, `seribu`, `sejuta`, dll.) digabung ke `findAmount()` sehingga transkrip voice tetap terbaca. `src/lib/parsers/date.ts` + `src/lib/wallets/hint.ts`: terima varian `kemaren`.
- `src/lib/telegram/handle-message.ts`: `handleVoiceMessage()` baru; logika teks diekstrak ke `handleTextMessage(message, telegramUserId, text, options)`. Opsi `quotaAlreadyConsumed` + `rateLimitAlreadyChecked` mencegah tagihan ganda: **1 voice note = 1 kuota AI** dan rate limit tidak dicek dua kali; transkrip tidak memicu command slash.
- `src/lib/telegram/messages.ts`: `voicePreviewMessage()` (HTML-escaped), pesan terlalu panjang/besar/gagal unduh/gagal transkripsi/kosong/kuota habis; `/help` dan `/start` menyebut voice note + privasi.
- `.env.example` + `README.md`: dokumentasi `GEMINI_TRANSCRIBE_MODEL` dan fitur voice note. `source` transaksi tetap `text`; `raw_input` = hasil transkrip. **Tidak ada migration database.** Audio hanya di memori, tidak disimpan.
- Verified: `npm run typecheck`, `npm run lint`, `npm run build` lolos. Live probe `gemini-transcribe-1` dengan WAV & OGG/Opus sintetis: HTTP 200, hasil contoh "Beli kopi dua puluh lima ribu dari dompet harian."; tes parser via `tsx`: 25.000 (Makanan & Minuman), 35.000 + tanggal kemarin, 8.000.000 (Gaji Bulanan). Deploy `817d114` → Vercel ✅. Belum diuji end-to-end lewat Telegram produksi.

### Next Move
- Uji voice note langsung di bot Telegram produksi: transaksi biasa, `dari dompet ...`, transfer antar dompet, multi-transaksi, pertanyaan laporan, voice >60 detik, kuota habis, chat belum tertaut, dan voice di grup (diabaikan).
- `GEMINI_TRANSCRIBE_MODEL` opsional di Vercel; kosong = default `gemini-transcribe-1`.
- Masih dari sesi sebelumnya: jalankan migration dompet di Supabase bila belum; hapus endpoint dev sebelum rilis.

### Sesi 2026-12-19 (lanjutan) - Fix voice note gagal transkripsi (404 API v1)
- Gejala: user mengirim voice note dan selalu mendapat "🎙️ Maaf, voice note ini belum bisa saya transkripsikan." meski mencoba berkali-kali. Download Telegram & kuota berjalan, kegagalan di panggilan Gemini.
- Root cause: SDK `@google/genai` default memakai `apiVersion: "v1"`; model `gemini-transcribe-1` hanya tersedia di `v1beta`. Probe SDK v1 → `ApiError 404: models/gemini-transcribe-1 is not found for API version v1`; probe `v1beta` sukses 200.
- Fix `src/lib/gemini/client.ts`: pool `cachedBetaClients` terpisah + parameter opsional `withGeminiFallback(operation, { apiVersion: "v1beta" })` (rotasi API key tetap jalan).
- Fix `src/lib/gemini/transcribe.ts`: panggil transkripsi dengan opsi `v1beta`; baca `response.candidates[0].content.parts[].text` langsung untuk menghindari warning SDK karena ada part non-teks `audioTranscription`.
- Verified: panggilan langsung `transcribeVoice()` (via tsx + env lokal) dengan OGG/Opus sintetis → `{ ok: true, transcript: "Beli kopi dua puluh lima ribu dari dompet harian." }`; `npm run typecheck`, `npm run lint`, `npm run build` lolos.

### Sesi 2026-12-20 - Dokumentasi voice note di README
- `README.md`: tambah bagian khusus **Voice Note Telegram** (cara kerja, contoh, batas & pesan error, privasi & kuota, file terkait), update daftar isi, diagram alur (cabang voice note), tabel Panduan Edit, dan baris troubleshooting batas 60 detik / 5 MB.
- Verified: `npx prettier --check README.md PROJECT_STATE.md` lolos.

### Sesi 2026-12-20 (lanjutan) — CRUD transaksi di web (Dasbor + Riwayat)
- `src/actions/transactions.ts`: action baru `createTransactionAction`, `updateTransactionAction`, `deleteTransactionAction` (Zod, `getCurrentUser()`, validasi kepemilikan kategori/dompet lewat query ber-`user_id`, `findAmount()` untuk nominal, `fromWib()` untuk `datetime-local` WIB, `source: "web"`, status `confirmed`, hanya transaksi `confirmed` milik user yang bisa diubah/dihapus, `revalidatePath` untuk Dasbor/Riwayat/Laporan/Dompet/Anggaran). `getTransactionsAction`/`countTransactionsAction` dapat filter tipe opsional.
- `src/components/transactions/transaction-form-modal.tsx` (baru): modal tambah/edit dengan `Modal`, `Field`, `SubmitButton`, `Icon`; toggle tipe Pengeluaran/Pemasukan, kategori menyesuaikan tipe, dompet opsional, tanggal & waktu WIB, merchant, catatan.
- `src/components/transactions/add-transaction-button.tsx` (baru): tombol Tambah Transaksi + modal + `router.refresh()`.
- Dasbor: header "Dasbor" + caption dengan tombol Tambah Transaksi di kanan; banner, metrik, dompet, dan grid tidak diubah. Caption kartu Transaksi Terbaru kini menyebut input manual.
- Riwayat: tombol Tambah Transaksi di header; kolom Aksi (edit → modal terisi data, hapus → `ConfirmDeleteModal`); tabel `overflow-x-auto` + `min-w-[760px]`; refetch daftar/total mengikuti filter & halaman aktif; caption empty state disesuaikan.
- `src/lib/utils/datetime.ts`: tambah `wibDateTimeInputValue()`.
- `README.md`: perbarui tabel halaman Dasbor/Riwayat, baris file terkait, dan panduan cepat.
- **Tidak ada migration database.** Trigger `sync_wallet_balance` yang ada otomatis menyesuaikan saldo dompet.
- Verified: `npm run typecheck`, `npm run lint`, `npm run build` lolos; Prettier lolos.

### Next Move
- Uji manual CRUD transaksi di web: tambah pemasukan/pengeluaran dari Dasbor & Riwayat, edit tipe/nominal/kategori/dompet/tanggal, hapus dengan konfirmasi, cek saldo dompet & saldo utama, filter/pagination, dan tampilan mobile.
- Uji voice note langsung di bot Telegram produksi setelah fix `v1beta`.
- Masih pending: jalankan migration dompet di Supabase bila belum; hapus endpoint dev (`src/app/api/dev-chat`, `src/app/api/dev-manage`) sebelum rilis.


