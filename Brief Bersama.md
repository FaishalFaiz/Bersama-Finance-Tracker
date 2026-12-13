# Rencana Pengembangan Finance Tracker Bot Telegram

*Proyek lomba · multi-user · Next.js, Supabase, Gemini, Vercel · 12 Desember 2026*

## Ringkasan

Finance tracker berbasis bot Telegram untuk banyak pengguna: pengguna mendaftar lewat bot atau lewat web, lalu cukup mengirim chat atau foto struk untuk mencatat pemasukan dan pengeluaran. LLM mengkategorikan otomatis, dan dasbor sederhana ter-update langsung. Setiap pengguna hanya melihat datanya sendiri, dan repo tetap bisa di-self-host oleh siapa pun yang ingin menjalankan versinya sendiri.

## Stack

- **App (UI + API):** Next.js (App Router) di Vercel. Satu repo, mudah dikerjakan coding agent.
- **Database:** Supabase Postgres. Gratis dan punya Realtime untuk dashboard live.
- **Akun dan login:** Supabase Auth untuk semua pengguna, dengan Row Level Security agar tiap pengguna hanya mengakses datanya sendiri.
- **Bot:** satu bot Telegram untuk semua pengguna, dengan webhook sebagai API route di aplikasi, tanpa n8n sehingga semuanya berjalan di Vercel.
- **LLM dan OCR:** Gemini (SDK `@google/genai`). Satu panggilan bisa membaca teks atau foto struk dan langsung mengkategorikan, jadi tidak perlu layanan OCR terpisah.
- **Grafik:** Recharts atau shadcn charts.
- **Saluran tambahan (opsional):** WhatsApp lewat Fonnte, dipasang sebagai adaptor terpisah setelah fitur inti selesai.

## Alur utama

1. Pengguna mengirim teks atau foto ke bot, lalu Telegram memanggil `/api/telegram`.
2. Server memeriksa secret token, mengabaikan `update_id` yang sudah pernah diproses, lalu mencari akun pengguna dari ID Telegram pengirim. Chat yang belum tertaut diarahkan ke pendaftaran.
3. Gemini mengembalikan JSON terstruktur: tipe (pemasukan atau pengeluaran), nominal, kategori dari daftar milik pengguna itu, merchant, deskripsi, tanggal, dan tingkat keyakinan.
4. Bot menampilkan preview dengan tombol Simpan, Ubah kategori, dan Batal. Draf disimpan di database dengan status `pending`, karena serverless tidak menyimpan state antar request.
5. Setelah dikonfirmasi, status menjadi `confirmed` dan dasbor pengguna itu yang sedang terbuka ter-update langsung lewat Supabase Realtime.

## Akun dan pendaftaran

Satu akun menampung data keuangan dan satu atau lebih identitas saluran (Telegram, nanti WhatsApp). Dua jalur pendaftaran bermuara di akun yang sama.

**Jalur bot (mulai dari bot)**

1. Pengguna membuka bot dan menekan Start.
2. Bot membuat akun otomatis, menyalin kategori bawaan, dan meminta persetujuan singkat soal pemrosesan data.
3. Pengguna langsung bisa mencatat. Untuk membuka dasbor, ia mengetik `/web` dan bot mengirim tautan login sekali pakai yang kedaluwarsa dalam beberapa menit.

**Jalur web (mulai dari web, lanjut di Telegram)**

1. Pengguna mendaftar di web dengan email dan password, atau tautan ajaib lewat email.
2. Halaman menampilkan tombol "Hubungkan Telegram": tautan ke bot dengan kode sekali pakai pada parameter `start`.
3. Bot mencocokkan kode itu ke akun web dan menautkan chat tersebut. Kode hanya berlaku sekali, kedaluwarsa dalam beberapa menit, dan disimpan sebagai hash.

**Aturan penautan**

- Satu chat hanya tertaut ke satu akun, dan satu akun punya satu Telegram aktif.
- Start tanpa kode di chat yang belum tertaut: bot bertanya apakah pengguna sudah punya akun web (hubungkan lewat web) atau ingin membuat akun baru. Ini mencegah akun ganda.
- Sediakan perintah untuk melepas tautan dan menghapus akun.
- Bot hanya melayani chat pribadi; grup diabaikan.

**Satu sistem login.** Semua pengguna, termasuk yang mendaftar lewat bot, memakai Supabase Auth. Akun pengguna jalur bot dibuat otomatis di server, dan login webnya diberikan lewat tautan sekali pakai. Pengiriman email bawaan Supabase terbatas (cek batas terbarunya), jadi jalur bot yang tanpa email lebih tahan beban, dan untuk banyak pendaftar web siapkan SMTP sendiri.

## Keputusan desain penting

- **Kategorisasi:** kirim daftar kategori milik pengguna itu ke Gemini dan batasi outputnya ke daftar tersebut (enum di schema JSON, plus "Lainnya"). Kalau keyakinan rendah, bot meminta pengguna memilih kategori.
- **Belajar dari koreksi:** simpan aturan `merchant → kategori` per pengguna setiap kali ia mengoreksi. Ini fitur pembeda yang mudah didemokan.
- **Nominal:** parser deterministik untuk `25rb`, `2jt`, dan `1,5jt` lebih andal daripada LLM. Pakai LLM untuk bagian lainnya, lalu validasi hasilnya dengan Zod.
- **Foto struk:** proses di memori saja dan jangan simpan gambarnya. Ini menghemat storage Supabase yang hanya 1 GB di tier gratis, dan lebih privat.
- **Respons webhook:** Telegram mengirim ulang update kalau tidak dibalas cepat. Dedupe `update_id` menjaga transaksi tidak tercatat ganda.
- **Inti tanpa saluran:** logika utama (membaca pesan, mengkategorikan, preview, simpan) terpisah dari saluran. Telegram dan nanti WhatsApp hanya adaptor tipis yang menerima pesan dan membalas.
- **Isolasi data:** setiap tabel punya `user_id` dan RLS aktif. Bot memakai service role di server, jadi setiap query di kode bot wajib dibatasi `user_id` lewat fungsi akses data yang seragam, dan ada tes untuk isolasi antar pengguna.

## Skema database (minimal)

- `profiles`: akun pengguna, tertaut ke Supabase Auth, dengan catatan persetujuan data dan waktu pendaftaran.
- `identities`: saluran (telegram, whatsapp), ID eksternal, dan `user_id`. Pasangan saluran dan ID eksternal unik.
- `link_codes`: kode penautan sekali pakai (disimpan sebagai hash), `user_id`, waktu kedaluwarsa, dan status terpakai.
- `categories`: nama, tipe, ikon, dan `user_id`. Kategori bawaan disalin ke tiap akun saat pendaftaran.
- `transactions`: `user_id`, tipe, nominal (integer rupiah), category\_id, merchant, deskripsi, occurred\_at, source (teks, foto, atau web), saluran, status, ID pesan asal (unik per saluran), raw\_input.
- `merchant_rules`: `user_id`, merchant, dan category\_id, untuk belajar dari koreksi.
- `usage_counters`: `user_id`, tanggal, dan jumlah permintaan AI, untuk batas harian.

Dompet, budget, dan tabel lain dilewati dulu. Semua tabel data memakai RLS berdasarkan `user_id`.

## Dashboard (simple)

- Kartu pemasukan, pengeluaran, dan saldo bulan ini.
- Donat pengeluaran per kategori.
- Grafik harian.
- Daftar transaksi terbaru.
- Filter bulan.
- Semua ter-update otomatis lewat Realtime, dan hanya menampilkan data pengguna yang sedang login.
- Halaman pengaturan: hubungkan atau lepas Telegram, kelola kategori, ekspor data, dan hapus akun.

## Yang perlu disetup

- **Project Supabase:** URL, anon key, dan service role key dari supabase.com. Aktifkan Auth dan jalankan `schema.sql` beserta kebijakan RLS.
- **`GEMINI_API_KEY`:** dari Google AI Studio.
- **`GEMINI_MODEL`:** nama model sebagai environment variable agar mudah diganti.
- **Bot Telegram:** buat lewat @BotFather untuk mendapat `TELEGRAM_BOT_TOKEN`, dan catat username bot untuk tautan penautan.
- **`TELEGRAM_WEBHOOK_SECRET`:** string acak buatan sendiri.
- **`APP_URL`:** alamat publik aplikasi, dipakai untuk tautan login dan penautan.
- **SMTP email:** hanya bila jalur pendaftaran web dipakai banyak orang.
- **Project Vercel:** dari repo GitHub, dengan semua environment variable di atas.
- **Fonnte (opsional):** token dan perangkat WhatsApp khusus untuk saluran WhatsApp.

Untuk uji lokal, Telegram butuh URL HTTPS publik, jadi gunakan preview deployment Vercel atau tunnel seperti cloudflared atau ngrok.

**Soal Gemini gratis:** kuota dihitung per project (bukan per API key), berbeda untuk tiap model, lebih ketat untuk model preview atau eksperimental, dan kuota harian direset tengah malam waktu Pasifik. Dengan banyak pengguna, semuanya memakai satu kuota yang sama, jadi beri batas harian per pengguna dan pesan sopan saat habis. Angka pastinya belum terverifikasi, jadi cek di AI Studio untuk model yang dipilih, dan pilih model Flash atau Flash-Lite yang stabil. Pengguna perlu tahu bahwa isi chat dan foto struk diproses oleh Gemini; cek juga ketentuan penggunaan data pada free tier.

## Fase pengerjaan

1. **Fondasi.** Repo, Next.js, Supabase, schema multi-user, RLS, Supabase Auth, dan `AGENTS.md`. Selesai kalau bisa mendaftar, login, dan deploy ke Vercel, dan tes isolasi data lulus.
2. **Bot teks dan pendaftaran lewat bot.** Webhook, akun otomatis dari `/start`, parser nominal, Gemini, preview dan simpan, serta `/undo`. Selesai kalau pengguna baru bisa mencatat `kopi 25rb` dari chat pertamanya.
3. **Dasbor, `/web`, dan pendaftaran lewat web.** Kartu, grafik, daftar, Realtime, tautan login sekali pakai, dan penautan Telegram lewat kode. Selesai kalau kedua jalur pendaftaran berakhir di dasbor yang berubah saat chat masuk.
4. **Foto struk dan perlindungan.** Gemini vision, batas harian per pengguna, batas laju, kebijakan privasi, serta ekspor dan hapus data. Selesai kalau foto struk menjadi preview yang benar dan akun bisa dihapus tuntas.
5. **Fitur pembeda.** Belajar dari koreksi, insight otomatis, dan perintah `/ringkasan`. Selesai kalau ada satu fitur yang tidak dimiliki tracker biasa.
6. **Poles.** Data demo, README setup, dan video demo. Selesai kalau orang lain bisa setup hanya dari README.
7. **WhatsApp (opsional).** Adaptor Fonnte, lihat bagian WhatsApp. Selesai kalau pesan teks dan foto lewat WhatsApp tercatat seperti lewat Telegram.

Repo tetap bisa di-self-host: siapkan `.env.example`, file `schema.sql`, skrip `set-webhook`, dan README langkah demi langkah. Layanan publik untuk demo dan repo untuk self-host berjalan berdampingan, dan itu nilai tambah di mata juri.

## WhatsApp (opsional)

WhatsApp ditambahkan lewat Fonnte sebagai identitas dan adaptor baru setelah fitur inti selesai, sehingga logika utama tidak berubah.

- **Risiko:** setahu saya Fonnte bukan API resmi Meta dan bekerja dengan menautkan nomor WhatsApp. Nomor bisa terkena banned, dan perangkat gratis sering terputus. Pakai nomor khusus, bukan nomor utama, dan jadikan Telegram jalur demo utama.
- **Pesan pertama dari pengguna:** Fonnte memblokir pengiriman pesan lebih dulu tanpa pesan masuk, jadi laporan terjadwal ke WhatsApp tidak bisa diandalkan.
- **Balasan dari aplikasi:** autoreply Fonnte tidak berfungsi saat webhook dipakai, jadi semua balasan dikirim lewat API kirim Fonnte.
- **Konfirmasi lewat teks:** tombol interaktif tidak seandal Telegram, jadi konfirmasi berupa balasan teks ("ya", "batal", atau angka untuk memilih kategori).
- **Keamanan webhook:** lindungi alamat webhook dengan secret, dan hanya proses nomor yang tertaut ke akun.
- **Perlu dicek:** harga dan paket gratis Fonnte, serta cara file gambar dikirim ke webhook.
- **Alternatif resmi:** WhatsApp Business Platform dari Meta lebih aman dari pemblokiran, tetapi setup-nya lebih berat dan biayanya berubah, jadi cek halaman resminya.

## Tips untuk coding agent

- Tulis `AGENTS.md` lebih dulu: stack, konvensi, dan aturan seperti "jangan pernah commit secret" serta "validasi semua output LLM dengan Zod".
- Beri satu fase per sesi dengan kriteria selesai yang jelas, dan minta tes untuk parser nominal serta skema output.
- Suruh agent menjalankan lint, typecheck, dan build setiap selesai satu tugas.
- Minta tes isolasi data sejak awal: pengguna A tidak boleh bisa membaca atau mengubah data pengguna B lewat web maupun bot.

## Privasi, batas, dan keamanan

Data keuangan milik orang lain membuat hal-hal berikut wajib ada sejak versi pertama.

- **Privasi:** halaman kebijakan privasi singkat, persetujuan saat pendaftaran, serta fitur ekspor dan hapus data. Pengguna perlu tahu bahwa chat dan foto struk diproses oleh Gemini. Perhatikan juga aturan pelindungan data pribadi di Indonesia.
- **Batas pemakaian:** batas harian permintaan AI per pengguna, batas laju per chat, dan pesan sopan saat habis. Selama masa lomba, pertimbangkan mode undangan atau batas jumlah pengguna.
- **Isolasi data:** RLS di database, fungsi akses data yang selalu menyertakan `user_id`, dan tes otomatis yang membuktikan pengguna A tidak bisa melihat data pengguna B.
- **Penyalahgunaan bot:** hanya chat pribadi yang dilayani, secret token webhook diperiksa di setiap request, dan kode penautan berlaku sekali dengan masa berlaku pendek.
- **Batas tier gratis:** database 500 MB dan Vercel Hobby (non-komersial) dipakai bersama semua pengguna. Cukup untuk lomba, tetapi bukan fondasi layanan sungguhan.

## Risiko dan antisipasi

- **Kebocoran data antar pengguna:** satu query tanpa filter `user_id` bisa membuka data orang lain. Cegah dengan RLS, fungsi akses data yang seragam, dan tes isolasi.
- **Kuota Gemini habis karena banyak pengguna:** beri batas harian per pengguna dan pesan sopan saat habis; pertimbangkan opsi pengguna membawa key sendiri.
- **Akun ganda dari dua jalur pendaftaran:** tanyakan pengguna saat Start tanpa kode di chat yang belum tertaut.
- **Rate limit Gemini (error 429):** bot harus membalas dengan sopan dan menyarankan coba lagi.
- **Supabase Free di-pause kalau sepi seminggu:** aktifkan project dan jalankan beberapa transaksi menjelang penjurian.
- **Hasil LLM yang salah:** itu sebabnya preview dan konfirmasi wajib ada.
- **Pesan ganda dari Telegram:** dedupe lewat `update_id`.
- **Perangkat WhatsApp terputus atau nomor di-banned:** Telegram tetap jalur utama, dan WhatsApp tidak menjadi satu-satunya jalur demo.
- **Demo gagal karena internet atau Telegram:** siapkan video demo dan tangkapan layar sebagai cadangan.
