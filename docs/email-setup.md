# Setup Email (SMTP) Supabase — Bersama

Dokumen ini dipakai saat pendaftaran / reset password gagal karena email tidak terkirim.

## Gejala

Response dari `https://<project>.supabase.co/auth/v1/signup` berupa **HTTP 500**:

```json
{
  "code": 500,
  "error_code": "unexpected_failure",
  "msg": "Error sending confirmation email"
}
```

Artinya: **Supabase sudah menerima data pendaftaran, tetapi gagal mengirim email lewat SMTP yang dikonfigurasi.** Ini bukan bug di kode aplikasi — user juga tidak dibuat (Supabase rollback), jadi tidak ada akun "setengah jadi".

Varian pesan lain yang penyebabnya sama:

- `Error sending magic link email`
- `Error sending recovery email`
- `Error sending invite email`

## Langkah 1 — Uji kredensial SMTP di luar Supabase

Isi dulu `SMTP_*` di `.env.local` **dengan nilai yang sama persis** seperti di Supabase Dashboard, lalu jalankan:

```bash
npm run smtp:test
```

atau tanpa mengisi `.env.local`:

```bash
node scripts/test-smtp.mjs --host smtp.resend.com --port 587 --user resend --pass re_xxxxxxxx --from "Bersama <no-reply@domainanda.com>"
```

Script ini melakukan handshake SMTP sungguhan (STARTTLS/TLS, `AUTH`, `MAIL FROM`, `RCPT TO`, `DATA`) dan menampilkan balasan server apa adanya. Dari situ kelihatan apakah masalahnya di host, port, kredensial, atau alamat pengirim.

Interpretasi hasil:

| Kode | Arti | Perbaikan |
|------|------|-----------|
| `535` / `534` | Username/password ditolak | Cek user & API key provider (lihat tabel di Langkah 3) |
| `530` / `504` | Butuh TLS / mekanisme auth tidak didukung | Pakai port 587 (STARTTLS) atau 465 (TLS) |
| `550` / `554` | Alamat pengirim ditolak | Domain pengirim belum diverifikasi di provider |
| Timeout | Port terblokir / host salah | Coba port 465 atau 587, cek host |

## Langkah 2 — Cocokkan dengan Supabase Dashboard

**Authentication → Settings → SMTP Settings** (aktifkan *Enable custom SMTP*), lalu isi:

| Field | Catatan |
|-------|---------|
| Host | mis. `smtp.resend.com`, `smtp.sendgrid.net`, `smtp.gmail.com` |
| Port | `587` (STARTTLS) atau `465` (TLS) |
| Username | sering **bukan** alamat email (lihat tabel provider) |
| Password | API key / App Password, bukan password akun |
| Sender email | **wajib** domain/alamat yang sudah diverifikasi provider |
| Sender name | `Bersama` |

> Kesalahan paling umum: kolom *Sender email* masih berisi placeholder seperti `no-reply@yourdomain.com` (contoh dari `.env.example`), atau memakai domain yang belum diverifikasi sehingga provider menolak di tahap `MAIL FROM`.

Setelah menyimpan, tunggu ±10 detik lalu ulangi pendaftaran.

## Langkah 3 — Konfigurasi per provider

| Provider | Host | Port | Username | Password | Syarat pengirim |
|----------|------|------|----------|----------|-----------------|
| **Resend** | `smtp.resend.com` | `587` | `resend` | API key (`re_...`) | Domain harus verified; untuk uji pakai `onboarding@resend.dev` (hanya bisa kirim ke email pemilik akun) |
| **SendGrid** | `smtp.sendgrid.net` | `587` | `apikey` (literal) | API key | *Single Sender* atau domain harus verified |
| **Brevo** | `smtp-relay.brevo.com` | `587` | login akun | SMTP key | Sender harus terdaftar |
| **Mailgun** | `smtp.mailgun.org` | `587` | `postmaster@mg.domain.com` | SMTP password | Domain verified |
| **Gmail** | `smtp.gmail.com` | `465` | alamat Gmail | **App Password** (2FA wajib) | Kirim dari alamat Gmail itu sendiri |

## Langkah 4 — URL Configuration

**Authentication → URL Configuration**:

- **Site URL**: `https://bersama-bot.vercel.app`
- **Redirect URLs** (tambahkan semua):
  - `https://bersama-bot.vercel.app/auth/callback`
  - `https://bersama-bot.vercel.app/auth/callback?next=/auth/update-password`
  - `http://localhost:3000/auth/callback`
  - `http://localhost:3000/auth/callback?next=/auth/update-password`

Tanpa ini, tautan di email bisa jatuh ke halaman yang salah (walau emailnya tetap terkirim).

## Langkah 5 — Template email

Salin HTML dari `docs/email-templates.md` ke **Authentication → Email Templates**:

- *Confirm signup* → template verifikasi pendaftaran
- *Magic Link* → tautan masuk
- *Reset Password* → reset password
- *Change Email Address* → ganti email

## Sementara waktu (unblock cepat)

Kalau SMTP belum siap tapi ingin tetap bisa dipakai demo:

**Authentication → Sign In / Providers → Email → matikan "Confirm email"**, lalu simpan.

Efeknya:

- `signUp` langsung mengembalikan sesi → user masuk ke `/dashboard` tanpa klik email.
- `email_confirmed_at` otomatis terisi, sehingga gate verifikasi di `src/proxy.ts` tidak memblokir.
- Reset password **tetap butuh SMTP**, jadi alur "Lupa password?" belum bisa dipakai sampai SMTP benar.

Aktifkan kembali "Confirm email" setelah SMTP beres.

## Cek cepat dari terminal

Uji langsung endpoint signup (tanpa membuka web):

```bash
curl -s -X POST "https://<project>.supabase.co/auth/v1/signup" \
  -H "apikey: <ANON_KEY>" -H "Content-Type: application/json" \
  -d '{"email":"tes@example.com","password":"RahasiaKu123!"}'
```

- `200` → email terkirim normal.
- `500 unexpected_failure / Error sending confirmation email` → SMTP bermasalah (dokumen ini).
- `429` → kena rate limit email Supabase, tunggu beberapa menit.
