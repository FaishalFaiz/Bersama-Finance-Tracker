# PROJECT_STATE.md — Bersama Finance Tracker

> State persistensi, rencana kerja, dan catatan handoff antar sesi.
> **Wajib di-update oleh agent di akhir setiap sesi.**

---

## 📅 Metadata

| Field | Value |
|-------|-------|
| **Project** | Bersama Finance Tracker |
| **Started** | 2026-12-12 |
| **Current Phase** | Fase 1: Fondasi — kode selesai, menunggu 3 langkah manual (schema, auth URL, deploy) |
| **Current Session** | 3 (Penyelesaian & verifikasi Fase 1) |
| **Last Updated** | 2026-12-13 |
| **Next Session Target** | Deploy Vercel, verifikasi auth, uji isolasi data 2 user |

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
- [x] Scripts bot Telegram (`set-webhook`, `delete-webhook`, `webhook-info`) + `test:isolation`
- [x] README setup/deploy, `.gitignore` allow `.env.example`
- [x] `npm run typecheck` & `npm run lint` & `npm run build` lolos
- [x] Kredensial Supabase diverifikasi live: `createUser` + `signInWithPassword` via API berhasil (akun uji dihapus lagi)
- [x] `supabase/schema.sql` divalidasi di PGlite: 10 tabel, 35 policy, 7 trigger, 11 kategori default, uji RLS A/B lolos
- [x] Graceful state saat tabel belum ada: `/dashboard` menampilkan panduan setup, bukan error 500
- [x] `(dashboard)/error.tsx` — error boundary dengan tombol "Coba lagi"

### 🔄 Next Up
- [ ] Jalankan `supabase/schema.sql` di Supabase Dashboard (SQL Editor) — **belum dijalankan**, REST masih 404 untuk `transactions`
- [ ] Jalankan `npm run test:isolation` setelah schema ada (verifikasi RLS 2 user)
- [ ] Set Site URL & Redirect URLs di Supabase Auth
- [ ] Deploy ke Vercel + env vars
- [ ] (Opsional) set SMTP untuk email konfirmasi massal

### ⏳ Fase 2+
Lihat `AGENTS.md` §8.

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
| 1 | Supabase project & keys | ✅ Done | URL + anon + service role sudah di `.env.local` |
| 2 | Schema SQL dijalankan | ⏳ Pending | Buka SQL Editor Supabase, Run `supabase/schema.sql` |
| 3 | Gemini API key | ✅ Done | Di `.env.local` |
| 4 | Telegram bot | ✅ Done | Token + username di `.env.local` |
| 5 | Vercel account | ⏳ Pending | Perlu connect repo GitHub |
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
