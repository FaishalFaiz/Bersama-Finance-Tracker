<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# AGENTS.md — Bersama Finance Tracker

> Aturan repo, struktur folder, perintah build/test, pola kode, dan direktori terlarang.
> File ini dibaca oleh coding agent sebelum memulai tugas apa pun.

---

## 1. Ringkasan Proyek

| Item | Detail |
|------|--------|
| **Nama** | Bersama — Finance Tracker via Telegram Bot |
| **Stack** | Next.js 16 (App Router) + TypeScript, Tailwind CSS 4, Supabase (Postgres + Auth + Realtime), Gemini AI (`@google/genai`), Vercel |
| **Arsitektur** | Monorepo single-app. Serverless functions di `/api/*`. Bot Telegram webhook di `/api/telegram`. |
| **Target** | Multi-user, self-hostable, demo-ready untuk lomba |

### Catatan Next.js 16 (penting)

- `middleware.ts` **deprecated** → gunakan `src/proxy.ts` dengan named export `proxy`.
- `params` dan `searchParams` di page/layout adalah **Promise** — harus di-`await`.
- `cookies()` dari `next/headers` **async** — harus di-`await`.
- Route Handlers `GET` bersifat dynamic secara default.
- `cacheComponents: true` + `partialPrefetching: true` aktif di `next.config.ts`. Jangan pakai `export const runtime` di route segment.
- Baca dokumentasi lokal di `node_modules/next/dist/docs/` sebelum menulis API baru.

---

## 2. Struktur Folder

```
bersama-finance-tracker/
├── .github/
│   └── workflows/           # CI/CD (lint, typecheck, build, deploy preview)
├── public/                  # Static assets (favicon, og-image, dll)
├── src/
│   ├── app/                 # Next.js App Router
│   │   ├── (auth)/          # Route group: login, register
│   │   ├── (dashboard)/     # Route group: dashboard, riwayat, dompet, laporan, anggaran, pengaturan
│   │   ├── api/             # API Routes (serverless)
│   │   │   ├── telegram/    # Webhook Telegram Bot
│   │   │   ├── transactions/# CRUD transaksi (server actions / route handlers)
│   │   │   ├── categories/  # CRUD kategori
│   │   │   ├── budgets/     # CRUD anggaran
│   │   │   ├── wallets/     # CRUD dompet
│   │   │   ├── ai/          # Gemini proxy (parse text, vision, categorize)
│   │   │   └── webhooks/    # Fonnte/WhatsApp (fase 7)
│   │   ├── auth/            # Callback / confirm routes (Supabase Auth)
│   │   ├── layout.tsx       # Root layout + fonts
│   │   ├── page.tsx         # Landing page (public)
│   │   └── globals.css      # Tailwind v4 + design tokens
│   ├── components/          # Shared UI components (custom-built, no UI libs)
│   │   ├── ui/              # Primitives (Button, Input, Card, Badge, Modal, Icon, dll)
│   │   ├── layout/          # Sidebar, Header, Footer, MobileDrawer
│   │   ├── landing/         # Section landing page (Header, Hero, Bento, dll)
│   │   ├── dashboard/       # MetricCard, TransactionList, BudgetProgress, Charts
│   │   ├── transactions/    # TransactionRow, TransactionForm, CategoryChips
│   │   ├── wallets/         # WalletCard, WalletForm
│   │   ├── categories/      # CategoryList, CategoryForm
│   │   ├── budgets/         # BudgetCard, BudgetForm
│   │   ├── charts/          # BarChart, DonutChart, Sparkline (Recharts wrapper)
│   │   └── telegrambot/     # ConnectionBanner, QRLink, MagicLinkButton
│   ├── actions/             # Server Actions (auth, transactions, dll)
│   ├── lib/                 # Core utilities & clients
│   │   ├── supabase/        # Browser, server, admin clients + queries + proxy helper
│   │   ├── gemini/          # Gemini AI client & prompts
│   │   ├── telegram/        # Telegram Bot API helpers
│   │   ├── parsers/         # Nominal parser (25rb, 2jt, 1,5jt), date parser
│   │   ├── validators/      # Zod schemas untuk API & AI output
│   │   ├── utils/           # Format rupiah, date helpers, cn (clsx), dll
│   │   └── constants/       # App constants (kategori default, limits, dll)
│   ├── hooks/               # Custom React hooks (useSupabaseRealtime, useDebounce, dll)
│   ├── types/               # TypeScript types (database, api, ai, components)
│   ├── middleware.ts        # ⛔ TIDAK DIPAKAI di Next 16 — pakai proxy.ts
│   └── proxy.ts             # Auth guard, redirect, security headers
├── supabase/
│   ├── schema.sql           # DDL lengkap: tables, indexes, RLS policies, functions
│   └── seed.sql             # Data demo (opsional)
├── scripts/
│   ├── set-webhook.mjs      # Set Telegram webhook ke Vercel URL
│   ├── delete-webhook.mjs   # Hapus webhook
│   └── webhook-info.mjs     # Cek webhook info
├── docs/
│   ├── architecture.md      # Arsitektur sistem & data flow
│   ├── api-contracts.md     # API contracts (request/response types)
│   ├── ai-prompts.md        # Gemini system prompts & few-shot examples
│   ├── telegram-bot.md      # Bot commands, flow, error handling
│   └── self-hosting.md      # Panduan self-host untuk juri/komunitas
├── .env.example             # Template environment variables
├── .env.local               # Local overrides (gitignored)
├── .gitignore
├── eslint.config.mjs
├── tsconfig.json
├── next.config.ts
├── package.json
├── package-lock.json        # npm lockfile
├── README.md                # Setup, deploy, kontribusi
└── PROJECT_STATE.md         # State, rencana, catatan handoff (di-update agent)
```

---

## 3. Perintah Utama

```bash
# Development
npm run dev              # Next.js dev server (Turbopack)

# Code Quality
npm run lint             # ESLint
npm run lint:fix         # ESLint --fix
npm run typecheck        # tsc --noEmit
npm run format           # Prettier --write
npm run format:check     # Prettier --check
npm run test:isolation   # Uji RLS 2 user (butuh schema + service role)

# Build & Deploy
npm run build            # Production build
npm run start            # Jalankan production server lokal

# Bot Telegram
npm run bot:set-webhook  # Set webhook ke APP_URL/api/telegram
npm run bot:delete-webhook
npm run bot:info         # Get webhook info
```

> **Package manager: npm** (jangan pakai pnpm/yarn).

---

## 4. Pola Kode & Konvensi

### 4.1 TypeScript
- **Strict mode**: `strict: true`. Tidak ada `any` tanpa komentar alasan.
- **Database types**: `src/types/database.ts` mengikuti `supabase/schema.sql` (bisa di-generate via Supabase CLI).
- **API contracts**: Zod schemas di `src/lib/validators/` → infer types dengan `z.infer<typeof schema>`.
- **Component props**: Interface eksplisit, hindari `React.FC`.

### 4.2 React / Next.js
- **Server Components by default**: `'use client'` hanya untuk interaktivitas (state, event handler, browser API).
- **Data fetching**: Server Components + `createClient()` dari `src/lib/supabase/server.ts`. Client components pakai SWR untuk mutasi & realtime.
- **Route groups**: `(auth)` untuk halaman publik, `(dashboard)` untuk protected routes.
- **Auth guard**: `src/proxy.ts` (bukan middleware) untuk refresh session & redirect.
- **Mutasi**: Server Actions di `src/actions/` dengan validasi Zod.

### 4.3 Supabase & Database
- **RLS wajib**: Semua tabel data user punya `user_id` dan policy `USING (auth.uid() = user_id)`.
- **Service role hanya di server**: `createAdminClient()` hanya di route handler/server action. Jangan pernah di client component.
- **Accessor functions**: `src/lib/supabase/queries.ts` selalu filter `user_id` eksplisit (defence in depth).
- **Realtime**: tabel `transactions`, `budgets`, `wallets` sudah masuk publication `supabase_realtime`.

### 4.4 AI / Gemini
- **Validasi output wajib**: Semua response Gemini divalidasi Zod. Tidak ada `JSON.parse` mentah.
- **Structured output**: `responseMimeType: "application/json"` + `responseSchema`.
- **Rate limiting**: per user per hari, track di `usage_counters`.

### 4.5 Telegram Bot
- **Webhook secret**: verifikasi header `X-Telegram-Bot-Api-Secret-Token`.
- **Deduplication**: tabel `processed_updates` (primary key channel + update id).
- **Stateless**: draft transaksi di DB (`status: 'pending'`).
- **Private chat only**: abaikan update dari grup/channel.

### 4.6 Styling (Tailwind CSS 4)
- **Design tokens** di `src/app/globals.css` via `@theme` (Tailwind v4, tanpa `tailwind.config.ts`).
- **Font**: Plus Jakarta Sans (headline) + Inter (body) via `next/font/google`.
- **Icons**: Material Symbols Outlined (sesuai design reference) via komponen `Icon`.
- **Nominal**: `tabular-nums` untuk semua angka & tanggal.
- **Shadows**: `ambient-shadow` untuk card, `floating-shadow` untuk floating widget.
- **Chat bubbles**: `chat-bubble-user` / `chat-bubble-assistant`.
- **UI library dilarang**: semua komponen dibuat manual (bukan shadcn/ui, Radix, MUI, dsb).

### 4.7 Error Handling
- **API routes**: `{ error: { code, message, details? } }` + status code tepat.
- **Client**: pesan error ramah di form/komponen.
- **Gemini errors**: handle 429/500/invalid JSON, balas pesan ramah.

### 4.8 Security
- **Secrets**: hanya `.env.local` dan Vercel Environment Variables. Jangan commit.
- **Input validation**: Zod di setiap API route & Server Action.
- **Service role**: server-only, tidak pernah di bundle browser.

---

## 5. Direktori & File Terlarang

| Pola | Alasan |
|------|--------|
| `src/middleware.ts` | Deprecated di Next 16 — pakai `src/proxy.ts` |
| Route Handler tanpa validasi Zod | Security risk |
| `any` tanpa komentar alasan | Type safety |
| Service role key di Client Component | Data leak |
| Query tabel user tanpa filter `user_id` (kecuali admin/bot) | RLS bypass |
| `console.log` di production code | Noise & perf |
| Hardcoded colors/spacing di komponen | Konsistensi design |
| `.env*` selain `.env.example` di git | Secret leak |
| `node_modules/`, `.next/`, `out/`, `build/`, `dist/` di git | Build artifacts |

---

## 6. Environment Variables (`.env.example`)

Lihat `.env.example` di root. Variabel wajib:
- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
- `GEMINI_API_KEY`, `GEMINI_MODEL`
- `TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_USERNAME`, `TELEGRAM_WEBHOOK_SECRET`
- `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_APP_NAME`

Opsional: `FONNTE_TOKEN`, `FONNTE_DEVICE_ID`, SMTP (`SMTP_*`).

---

## 7. Database Schema Overview

> Detail lengkap di `supabase/schema.sql`

| Tabel | Kunci | RLS | Catatan |
|-------|-------|-----|---------|
| `profiles` | `id` (FK auth.users) | ✅ | Data user, consent, onboarding |
| `identities` | `id`, `provider`, `external_id`, `user_id` | ✅ | Telegram/WhatsApp linking |
| `link_codes` | `id`, `user_id`, `code_hash`, `expires_at` | ✅ | Kode tautan sekali pakai |
| `categories` | `id`, `user_id`, `name`, `type`, `icon` | ✅ | Default dikopi saat register |
| `wallets` | `id`, `user_id`, `name`, `balance`, `icon` | ✅ | Alokasi dana — pembagian saldo utama (`balance` disinkronkan trigger dari `transactions.wallet_id`) |
| `transactions` | `id`, `user_id`, `type`, `amount`, `category_id`, `wallet_id`, `occurred_at`, `status` | ✅ | Ledger utama |
| `budgets` | `id`, `user_id`, `category_id`, `amount`, `period_start/end` | ✅ | Bulanan |
| `merchant_rules` | `id`, `user_id`, `merchant_normalized`, `category_id` | ✅ | Belajar dari koreksi |
| `usage_counters` | `id`, `user_id`, `day`, `ai_requests` | ✅ | Rate limit harian |
| `processed_updates` | `channel`, `external_update_id` | service role | Dedupe webhook |

---

## 8. Workflow Agent (Sesuai Fase)

### Fase 1: Fondasi (selesai)
- [x] Setup TypeScript strict, ESLint, Prettier, npm scripts
- [x] Install deps (Supabase, Gemini, Zod, SWR, Recharts, date-fns, clsx, tailwind-merge, lucide-react)
- [x] Design tokens Tailwind v4 + font next/font
- [x] Supabase clients (browser, server, admin, queries)
- [x] `supabase/schema.sql` dengan RLS, trigger, realtime
- [x] Auth: login, register, callback, server actions, `proxy.ts` guard
- [x] Landing page custom components
- [ ] Deploy ke Vercel + env vars + verify build
- [ ] Test isolasi data 2 user

### Fase 2: Bot Telegram + Teks
- [ ] Webhook `/api/telegram` dengan secret verification & dedupe
- [ ] `/start` handler + consent
- [ ] Nominal parser (25rb, 2jt, 1,5jt, 50k, dll)
- [ ] Gemini categorization + Zod validation
- [ ] Preview flow (pending → inline keyboard → confirmed)
- [ ] `/undo`

### Fase 3: Dashboard Web + Realtime + Link (SELESAI)
- [x] Dashboard layout (Sidebar + Main) dari design reference
- [x] Metric cards + realtime
- [x] Transaction list + filter
- [x] Budget progress + donut chart
- [x] Magic link `/web`
- [x] Link Telegram dari web (`link_code` → deep link)

### Fase 4: Foto Struk + Protection
- [ ] Gemini Vision (in-memory, jangan simpan gambar)
- [ ] Daily AI limit + rate limit per chat
- [ ] Privacy policy, consent, export data, delete account

### Fase 5: Fitur Pembeda
- [ ] Merchant rules learning
- [ ] Auto-insight
- [ ] `/ringkasan`

### Fase 6: Polish
- [ ] Seed demo, README, video demo, bug bash

### Fase 7: WhatsApp (Opsional)
- [ ] Fonnte adaptor

---

## 9. Catatan Handoff

File **`PROJECT_STATE.md`** di root wajib di-update di akhir setiap sesi. Ini menjaga progres tidak hilang antar context window/sesi.

---

## 10. Referensi Desain

- `DESIGN.md` — design tokens (warna, tipografi, spacing, radius, komponen)
- `design-refrence/*/code.html` — 6 halaman referensi:
  1. `dasbor_utama_bersama` — Dashboard utama
  2. `landing_page_bersama` — Landing page publik
  3. `riwayat_detail_transaksi` — Riwayat transaksi
  4. `dompet_kategori_bersama` — Dompet & Kategori
  5. `pengaturan_anggaran` — Anggaran & Pengaturan
  6. `laporan_wawasan_keuangan` — Laporan & Insight

> **Aturan**: Ikuti design reference **persis**. Jika ada deviasi, dokumentasikan di `PROJECT_STATE.md`.

---

*File ini di-maintain oleh coding agent. Update saat ada perubahan arsitektur/konvensi.*
