# Template Email Supabase - Brand Bersama

Template HTML berikut disarankan untuk di-copy ke **Supabase Dashboard → Authentication → Email Templates**. Setiap template menggunakan warna dan typografi brand Bersama.

## Warna & Typografi Brand

| Variabel | Nilai | Digunakan untuk |
|----------|-------|----------------|
| Primary | `#006c49` | Background header, logo tile |
| Primary Container | `#10b981` | Tombol CTA |
| On Primary | `#ffffff` | Teks di atas background primary |
| Surface | `#f8f9ff` | Latar halaman |
| Surface Container | `#ffffff` | Latar card/container |
| On Surface | `#121c2a` | Heading/teks utama |
| On Surface Variant | `#3c4a42` | Teks body |
| Outline Variant | `#bbcabf` | Border, garis pemisah |

**Font:** `Plus Jakarta Sans` (heading) & `Inter` (body) - standar Supabase.

---

## Template 1: Confirm Signup (Registrasi)

**Judul di Supabase:** `Confirm signup`

```html
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
</head>
<body style="margin:0;padding:24px;background:#f8f9ff;font-family:'Inter',system-ui,sans-serif;">
  <table role="presentation" width="100%" style="max-width:480px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #bbcabf;">
    <tr>
      <td style="padding:32px 24px 24px;text-align:center;background:#006c49;border-radius:16px 16px 0 0;">
        <svg width="48" height="48" viewBox="0 0 315 315" fill="none" style="display:block;margin:0 auto 12px;">
          <rect x="48.75" y="48.75" width="266.25" height="266.25" rx="67.5" fill="#10b981"/>
          <rect x="102" y="203.25" width="43.5" height="72.75" rx="12" fill="white"/>
          <rect x="159.75" y="150" width="43.5" height="126" rx="12" fill="white"/>
          <rect x="218.25" y="102" width="43.5" height="174" rx="12" fill="white"/>
        </svg>
        <h1 style="margin:0;font-family:'Plus Jakarta Sans',system-ui,sans-serif;font-size:24px;font-weight:700;color:#ffffff;">Bersama</h1>
      </td>
    </tr>
    <tr>
      <td style="padding:32px 24px;">
        <h2 style="margin:0 0 16px;font-family:'Plus Jakarta Sans',system-ui,sans-serif;font-size:20px;font-weight:600;color:#121c2a;">Verifikasi email Anda</h2>
        <p style="margin:0 0 24px;font-size:16px;line-height:1.5;color:#3c4a42;">Halo, terima kasih sudah mendaftar di Bersama. Klik tombol di bawah untuk memverifikasi email dan mulai mencatat keuangan lewat Telegram.</p>
        <table role="presentation" width="100%">
          <tr>
            <td align="center">
              <a href="{{ .ConfirmationURL }}" style="display:inline-block;padding:14px 28px;background:#10b981;color:#ffffff;font-family:'Inter',system-ui,sans-serif;font-size:16px;font-weight:600;text-decoration:none;border-radius:12px;box-shadow:0 2px 8px rgba(16,185,129,0.3);">Verifikasi Email</a>
            </td>
          </tr>
        </table>
        <p style="margin:24px 0 0;font-size:13px;color:#6c7a71;">Tautan berlaku 24 jam. Jika tidak Anda daftarkan, abaikan email ini.</p>
        <hr style="margin:24px 0;border:none;border-top:1px solid #bbcabf;">
        <p style="margin:0;font-size:12px;color:#6c7a71;text-align:center;">© {{ .SiteURL }} · Keuangan Pribadi</p>
      </td>
    </tr>
  </table>
</body>
</html>
```

---

## Template 2: Magic Link (Login Tanpa Password)

**Judul di Supabase:** `Magic Link`

```html
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
</head>
<body style="margin:0;padding:24px;background:#f8f9ff;font-family:'Inter',system-ui,sans-serif;">
  <table role="presentation" width="100%" style="max-width:480px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #bbcabf;">
    <tr>
      <td style="padding:32px 24px 24px;text-align:center;background:#006c49;border-radius:16px 16px 0 0;">
        <svg width="48" height="48" viewBox="0 0 315 315" fill="none" style="display:block;margin:0 auto 12px;">
          <rect x="48.75" y="48.75" width="266.25" height="266.25" rx="67.5" fill="#10b981"/>
          <rect x="102" y="203.25" width="43.5" height="72.75" rx="12" fill="white"/>
          <rect x="159.75" y="150" width="43.5" height="126" rx="12" fill="white"/>
          <rect x="218.25" y="102" width="43.5" height="174" rx="12" fill="white"/>
        </svg>
        <h1 style="margin:0;font-family:'Plus Jakarta Sans',system-ui,sans-serif;font-size:24px;font-weight:700;color:#ffffff;">Bersama</h1>
      </td>
    </tr>
    <tr>
      <td style="padding:32px 24px;">
        <h2 style="margin:0 0 16px;font-family:'Plus Jakarta Sans',system-ui,sans-serif;font-size:20px;font-weight:600;color:#121c2a;">Masuk ke Bersama</h2>
        <p style="margin:0 0 24px;font-size:16px;line-height:1.5;color:#3c4a42;">Klik tombol di bawah untuk masuk ke dasbor tanpa password. Tautan ini berlaku 1 jam.</p>
        <table role="presentation" width="100%">
          <tr>
            <td align="center">
              <a href="{{ .ConfirmationURL }}" style="display:inline-block;padding:14px 28px;background:#10b981;color:#ffffff;font-family:'Inter',system-ui,sans-serif;font-size:16px;font-weight:600;text-decoration:none;border-radius:12px;box-shadow:0 2px 8px rgba(16,185,129,0.3);">Masuk Sekarang</a>
            </td>
          </tr>
        </table>
        <p style="margin:24px 0 0;font-size:13px;color:#6c7a71;">Tautan ini berlaku 1 jam. Jika tidak Anda minta, abaikan email ini.</p>
        <hr style="margin:24px 0;border:none;border-top:1px solid #bbcabf;">
        <p style="margin:0;font-size:12px;color:#6c7a71;text-align:center;">© {{ .SiteURL }} · Keuangan Pribadi</p>
      </td>
    </tr>
  </table>
</body>
</html>
```

---

## Template 3: Reset Password

**Judul di Supabase:** `Reset Password`

```html
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
</head>
<body style="margin:0;padding:24px;background:#f8f9ff;font-family:'Inter',system-ui,sans-serif;">
  <table role="presentation" width="100%" style="max-width:480px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #bbcabf;">
    <tr>
      <td style="padding:32px 24px 24px;text-align:center;background:#006c49;border-radius:16px 16px 0 0;">
        <svg width="48" height="48" viewBox="0 0 315 315" fill="none" style="display:block;margin:0 auto 12px;">
          <rect x="48.75" y="48.75" width="266.25" height="266.25" rx="67.5" fill="#10b981"/>
          <rect x="102" y="203.25" width="43.5" height="72.75" rx="12" fill="white"/>
          <rect x="159.75" y="150" width="43.5" height="126" rx="12" fill="white"/>
          <rect x="218.25" y="102" width="43.5" height="174" rx="12" fill="white"/>
        </svg>
        <h1 style="margin:0;font-family:'Plus Jakarta Sans',system-ui,sans-serif;font-size:24px;font-weight:700;color:#ffffff;">Atur Ulang Password</h1>
      </td>
    </tr>
    <tr>
      <td style="padding:32px 24px;">
        <h2 style="margin:0 0 16px;font-family:'Plus Jakarta Sans',system-ui,sans-serif;font-size:20px;font-weight:600;color:#121c2a;">Kami menerima permintaan reset password</h2>
        <p style="margin:0 0 24px;font-size:16px;line-height:1.5;color:#3c4a42;">Klik tombol di bawah untuk membuat password baru. Tautan ini berlaku 1 jam. Jika bukan Anda, abaikan email ini.</p>
        <table role="presentation" width="100%">
          <tr>
            <td align="center">
              <a href="{{ .ConfirmationURL }}" style="display:inline-block;padding:14px 28px;background:#10b981;color:#ffffff;font-family:'Inter',system-ui,sans-serif;font-size:16px;font-weight:600;text-decoration:none;border-radius:12px;box-shadow:0 2px 8px rgba(16,185,129,0.3);">Buat Password Baru</a>
            </td>
          </tr>
        </table>
        <p style="margin:24px 0 0;font-size:13px;color:#6c7a71;">Tautan berlaku 1 jam. Jika Anda tidak meminta reset password, abaikan email ini.</p>
        <hr style="margin:24px 0;border:none;border-top:1px solid #bbcabf;">
        <p style="margin:0;font-size:12px;color:#6c7a71;text-align:center;">© {{ .SiteURL }} · Keuangan Pribadi</p>
      </td>
    </tr>
  </table>
</body>
</html>
```

---

## Template 4: Change Email (Opsional)

Menggunakan pola Template 1 dengan subjek "Perubahan Email" dan teks yang sesuai.

---

## Cara Memasang di Supabase Dashboard

1. Buka **Supabase → Authentication → Settings → Email Templates**
2. Untuk setiap template (Confirm signup, Magic Link, Reset Password):
   - Pilih tab **Custom**
   - Ganti isi editor HTML dengan template di atas
   - Pastikan variabel `{{ .ConfirmationURL }}` tersisa (Supabase menyisipkannya otomatis)
   - Simpan perubahan
3. (Opsional) Set **Site URL** di **Authentication → URL Configuration** ke `https://domain-anda.vercel.app`
4. Aktifkan **SMTP Settings** jika ingin menggunakan SMTP kustom (melalui Dashboard Supabase)

---

Setelah template disimpan, test dengan mendaftar akun baru atau meminta reset password — email yang keluar seharusnya muncul dengan warna hijau Bersama (#006c49 & #10b981) dan font Jakarta/Inter.