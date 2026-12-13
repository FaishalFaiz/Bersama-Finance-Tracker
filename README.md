# Bersama — Finance Tracker

Asisten keuangan pribadi lewat Telegram. Kirim pesan seperti **“makan siang 35 ribu”** atau foto struk, lalu AI mencatat dan mengategorikan otomatis ke dasbor web yang rapi.

> Status: **Fase 1 — Fondasi** (landing page, auth, RLS, Supabase, siap deploy).

## Stack

- **Next.js 16** (App Router, Turbopack, Cache Components) + **TypeScript** strict
- **Tailwind CSS 4** (design token di `src/app/globals.css`)
- **Supabase** (Postgres, Auth, Realtime) — RLS di setiap tabel data user
- **Gemini AI** (`@google/genai`) — fase 2
- **Vercel** untuk deploy

## Menjalankan lokal

```bash
npm install
cp .env.example .env.local   # isi nilai sebenarnya
npm run dev
```

Buka <http://localhost:3000>.

### Environment variables

| Variable | Wajib | Keterangan |
|----------|-------|------------|
| `NEXT_PUBLIC_APP_URL` | ✅ | `http://localhost:3000` atau URL produksi |
| `NEXT_PUBLIC_APP_NAME` | — | Default `Bersama` |
| `NEXT_PUBLIC_SUPABASE_URL` | ✅ | URL project Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | ✅ | Publishable/anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | ✅ | **Server-only**, jangan pernah diekspos ke browser |
| `GEMINI_API_KEY` | fase 2 | Google AI Studio |
| `GEMINI_MODEL` | fase 2 | Default `gemini-1.5-flash-latest` |
| `TELEGRAM_BOT_TOKEN` | fase 2 | Dari @BotFather |
| `TELEGRAM_BOT_USERNAME` | fase 2 | Default `BersamaFinanceBot` |
| `TELEGRAM_WEBHOOK_SECRET` | fase 2 | String acak; dikirim ke Telegram saat set webhook |

`.env.local` sudah di-`.gitignore`. Hanya `.env.example` yang ikut di-commit.

## Setup Supabase

1. Buat project di [supabase.com](https://supabase.com).
2. Buka **SQL Editor**, salin seluruh isi `supabase/schema.sql`, lalu **Run**.
   - File ini membuat 10 tabel, index, RLS policy, trigger `handle_new_user()`, kategori default, dan menambahkan tabel realtime.
3. Buka **Authentication → URL Configuration**:
   - **Site URL**: `http://localhost:3000` (lokal) atau URL Vercel.
   - **Redirect URLs**: tambahkan
     - `http://localhost:3000/auth/callback`
     - `https://<domain-produksi>/auth/callback`
4. Untuk demo cepat, matikan **Confirm email** di **Authentication → Providers → Email** (opsional). Jika dibiarkan aktif, user harus klik tautan konfirmasi sebelum bisa masuk.

Setelah schema dijalankan, setiap user baru otomatis mendapat row `profiles` + 11 kategori default.

## Keamanan data

- Semua tabel data user memakai RLS `auth.uid() = user_id`.
- Query aplikasi di `src/lib/supabase/queries.ts` **selalu** menambahkan filter `user_id` (defence in depth).
- Service role hanya dipakai di server (`src/lib/supabase/admin.ts`) untuk kebutuhan bot/admin.
- `src/proxy.ts` me-refresh session Supabase dan mengarahkan user yang belum login dari `/dashboard` ke `/login`.

### Uji isolasi data

1. Daftar dua akun (user A dan user B).
2. Login sebagai A, catat transaksi (fase 2) atau data kategori.
3. Login sebagai B — data A tidak boleh muncul di UI maupun API.
4. Verifikasi tambahan via REST: request dengan JWT B ke `transactions` tidak boleh mengembalikan row milik A.

## Telegram bot (fase 2)

Script helper sudah tersedia:

```bash
npm run bot:set-webhook -- --url https://domain-produksi
npm run bot:info
npm run bot:delete-webhook
```

Webhook akan diarahkan ke `/api/telegram` (route handler menyusul di fase 2). Telegram mewajibkan HTTPS.

## Deploy ke Vercel

1. Push repo ke GitHub.
2. Import project di Vercel.
3. Tambahkan semua environment variable dari tabel di atas (termasuk service role — hanya sebagai server env).
4. Deploy, lalu update **Site URL** + **Redirect URLs** Supabase ke domain produksi.
5. Jalankan `npm run bot:set-webhook -- --url https://domain-produksi` setelah route bot tersedia.

## Scripts

```bash
npm run dev              # Development (Turbopack)
npm run build            # Production build
npm run start            # Jalankan build lokal
npm run lint             # ESLint
npm run typecheck        # tsc --noEmit
npm run format           # Prettier
npm run bot:set-webhook  # Set webhook Telegram
npm run bot:delete-webhook
npm run bot:info
```

## Struktur singkat

```
src/
├── app/
│   ├── (auth)/            # /login, /register
│   ├── (dashboard)/       # /dashboard (protected)
│   ├── auth/callback/     # Supabase PKCE callback
│   ├── page.tsx           # Landing page
│   └── globals.css        # Design tokens (Calm Ledger)
├── actions/               # Server Actions (auth)
├── components/            # UI custom (tanpa library komponen)
├── lib/supabase/          # client, server, admin, queries, proxy helper
├── lib/utils/             # cn, format rupiah/tanggal, periode
├── proxy.ts               # Auth guard Next.js 16 (pengganti middleware)
└── types/database.ts
supabase/schema.sql
```

## Referensi desain

- `DESIGN.md` — token warna, tipografi, spacing, radius
- `design-refrence/*/code.html` — 6 halaman referensi (landing, dashboard, riwayat, dompet, anggaran, laporan)

Semua komponen UI dibuat manual mengikuti referensi; tidak memakai shadcn/ui/Radix.
