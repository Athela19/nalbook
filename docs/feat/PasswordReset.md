# Password Reset

Status: `review`
Modul PRD: Identity
Terakhir diperbarui: 2026-11-28

## Tujuan

Memberi pengguna cara mandiri mengatur ulang kata sandi ketika lupa, tanpa harus menghubungi administrator. Verifikasi dilakukan dengan kode OTP 6 digit yang dikirim ke email terdaftar.

## Ruang lingkup

**Termasuk:**

- Permintaan kode verifikasi lewat email.
- Verifikasi OTP 6 digit dan pengaturan kata sandi baru dalam satu langkah.
- Pengiriman ulang kode dengan jeda 60 detik.
- Rate limit per akun dan per IP.
- Pencabutan seluruh sesi aktif setelah kata sandi direset.
- Audit log untuk permintaan, kegagalan, dan keberhasilan reset.
- Halaman `/lupa-kata-sandi` dan dua endpoint REST.

**Tidak termasuk:**

- Registrasi publik.
- Reset lewat SMS atau aplikasi authenticator.
- Fitur ubah kata sandi dari dalam aplikasi (belum dibuat).
- MFA.

## Aktor dan izin

| Aktor | Izin |
| --- | --- |
| Staf internal | Mengatur ulang kata sandi akun sendiri lewat email |
| Klien portal | Mengatur ulang kata sandi akun portal sendiri lewat email |
| Administrator | Tetap dapat melakukan reset manual lewat pengelolaan pengguna (di luar fitur ini) |

## Alur pengguna

1. Pengguna membuka `/lupa-kata-sandi`.
2. Pengguna mengisi email lalu memilih **Kirim kode verifikasi** (Langkah 1).
3. Sistem selalu menampilkan pesan generik: “Jika email terdaftar, kode verifikasi telah dikirim.”
4. Jika akun aktif ditemukan, sistem membuat OTP 6 digit, menyimpan hash OTP, dan mengirim email.
5. Pengguna memasukkan kode OTP 6 digit (Langkah 2) untuk diverifikasi.
6. Setelah kode OTP valid, pengguna memasukkan kata sandi baru dan konfirmasi kata sandi baru (Langkah 3).
7. Sistem menyimpan hash kata sandi baru, mengosongkan lockout, mencabut semua sesi, dan menulis audit log.
8. Pengguna diarahkan ke `/masuk?reset=1` dan melihat pesan sukses.

## Aturan bisnis

- Mengacu pada `BR-012` di `docs/PRD.md`: setiap perubahan penting tercatat di audit log.
- Respons permintaan kode tidak boleh membocorkan keberadaan akun.
- OTP berlaku 10 menit dan hanya dapat dipakai sekali.
- OTP disimpan sebagai hash HMAC-SHA256, bukan teks asli.
- Maksimal 5 percobaan salah per OTP; setelah itu OTP hangus.
- Permintaan baru menghanguskan OTP sebelumnya.
- Maksimal 3 permintaan per akun dalam 15 menit; kelebihan tidak dikirim dan respons tetap generik.
- Maksimal 10 permintaan per IP dalam 15 menit; kelebihan menghasilkan `429 RATE_LIMITED`.
- Maksimal 20 percobaan verifikasi gagal per IP dalam 15 menit.
- Kata sandi baru minimal 8 karakter dan tidak boleh sama dengan kata sandi lama.
- Hanya akun berstatus `active` yang dapat melakukan reset.
- Reset berhasil mengosongkan `failed_login_attempts`, `locked_until`, dan `must_change_password`.
- Seluruh sesi pengguna dicabut setelah reset berhasil.

## Data dan relasi

State OTP disimpan langsung di tabel `users`; tidak ada tabel token reset terpisah.

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| `reset_otp_hash` | text | Hash HMAC OTP, null = tidak ada OTP aktif |
| `reset_otp_expires_at` | timestamptz | Masa berlaku OTP |
| `reset_otp_attempts` | integer | Jumlah percobaan salah, default 0 |
| `reset_otp_requested_at` | timestamptz | Waktu permintaan terakhir untuk jeda kirim ulang 60 detik |

Riwayat permintaan, IP, dan `request_id` tetap tercatat di `audit_logs`. Rate limit per akun dihitung dari audit log `password_reset_requested` milik user tersebut; rate limit per IP juga memakai audit log.

## Endpoint

| Method | Endpoint | Fungsi |
| --- | --- | --- |
| POST | `/api/v1/auth/password/forgot` | Kirim OTP ke email |
| POST | `/api/v1/auth/password/reset` | Verifikasi OTP dan simpan kata sandi baru |

### Permintaan kode

```json
{ "email": "nama@email.com" }
```

Respons `200`:

```json
{
  "data": { "message": "Jika email terdaftar, kode verifikasi telah dikirim." },
  "meta": { "request_id": "uuid" }
}
```

### Reset kata sandi

```json
{
  "email": "nama@email.com",
  "code": "123456",
  "password": "kata-sandi-baru"
}
```

Respons `200`:

```json
{
  "data": { "message": "Kata sandi berhasil diperbarui. Silakan masuk dengan kata sandi baru." },
  "meta": { "request_id": "uuid" }
}
```

Kode error: `VALIDATION_ERROR`, `RATE_LIMITED`, `INVALID_RESET_CODE`, `PASSWORD_REUSED`, `INTERNAL_ERROR`.

## Komponen UI

| Komponen | Teks Indonesia | Keterangan |
| --- | --- | --- |
| Judul langkah 1 | Lupa kata sandi? | Penjelasan singkat dan input email |
| Tombol | Kirim kode verifikasi | Mengirim OTP |
| Judul langkah 2 | Verifikasi kode | Input kode OTP 6 digit |
| Tombol | Verifikasi kode | Memverifikasi OTP |
| Judul langkah 3 | Buat kata sandi baru | Input kata sandi baru dan konfirmasi |
| Tombol | Simpan kata sandi baru | Menyimpan kata sandi |
| Tombol | Kirim ulang kode | Aktif setelah jeda 60 detik |
| Tautan | Kembali ke halaman masuk | Menuju `/masuk` |
| Pesan | Jika email terdaftar, kode verifikasi telah dikirim. | Toast informasi di kanan bawah |
| Pesan | Kata sandi berhasil diperbarui. Silakan masuk dengan kata sandi baru. | Toast sukses di halaman masuk |

Komponen dasar memakai `Card`, `Input`, `Button`, dan `Alert` bersama agar tampilan konsisten dengan halaman lain. Semua pesan error, sukses, dan informasi ditampilkan sebagai toast di kanan bawah, bukan sebagai teks di dalam form.

## Status dan transisi

| Status | Label UI | Transisi berikutnya |
| --- | --- | --- |
| `email` | Lupa kata sandi? | Ke `verify_code` setelah permintaan diproses |
| `verify_code` | Verifikasi kode | Ke `new_password` setelah OTP valid |
| `new_password` | Buat kata sandi baru | Ke `/masuk?reset=1` setelah reset berhasil |

## Kriteria selesai

- [x] Pengguna dapat meminta OTP lewat email.
- [x] OTP 6 digit berlaku 10 menit dan hanya sekali pakai.
- [x] OTP disimpan sebagai hash.
- [x] Kata sandi baru minimal 8 karakter dan tidak boleh sama dengan yang lama.
- [x] Reset mencabut seluruh sesi aktif.
- [x] Rate limit per akun dan per IP diterapkan.
- [x] Respons tidak membocorkan keberadaan akun.
- [x] Audit log mencatat permintaan, kegagalan, dan keberhasilan.
- [x] Endpoint REST tersedia dan memakai service yang sama dengan halaman web.
- [x] Lint dan build lolos.
- [ ] Diuji end-to-end dengan SMTP produksi.

## Catatan teknis

- OTP dibuat dengan `randomInt` dan di-hash memakai `hashToken` yang sudah dipakai sesi.
- Service `requestPasswordReset` dan `resetPassword` berada di `lib/auth/password-reset.ts` dan dipakai bersama oleh Server Action serta Route Handler.
- Pengiriman email memakai Nodemailer dengan konfigurasi SMTP dari environment.
- Jika pengiriman email gagal, state OTP di `users` dikosongkan dan error dicatat di log server; respons tetap generik.
- Reset kata sandi, pengosongan state OTP, pencabutan sesi, dan audit log dilakukan dalam satu transaksi database.
- Rate limit per akun dan per IP memakai `countAudit`; rate limit per akun memfilter `user_id`.
- Jeda kirim ulang 60 detik ditegakkan di server memakai `users.reset_otp_requested_at`.
- Migrasi awal ada di `db/migrations/0006_password_reset.sql`; migrasi `0007_password_reset_users.sql` memindahkan state OTP ke `users` dan menghapus tabel token lama.
- Pencarian akun memakai `lower(email)` dengan `LIMIT 1`, konsisten dengan login; email dianggap unik dalam praktik organisasi.

## Referensi

- `docs/PRD.md` — modul Identity dan `BR-012`
- `docs/ERD.md` — 3.1 Identitas dan akses
- `docs/API.md` — 7.1 Autentikasi
- `docs/feat/Authentication.md` — alur login dan sesi
