# API — Kontrak API v1

Status: draft
Versi: 1.0
Terakhir diperbarui: 2026-11-27
Terkait: [TRD](./TRD.md) · [ERD](./ERD.md) · [DESIGN](./DESIGN.md)

## 1. Prinsip

- REST, JSON, versi di URL: `/api/v1`.
- Resource memakai kata benda jamak: `/clients`, `/journals`.
- Aksi khusus memakai sub-resource: `/journals/{id}/post`.
- Semua waktu memakai ISO 8601 UTC (`2026-11-27T07:30:00Z`).
- Semua nominal dikirim sebagai string desimal (`"1250000.00"`) agar presisi tidak hilang.
- Perubahan kontrak yang merusak wajib menaikkan versi.

## 2. Autentikasi

| Area | Metode |
| --- | --- |
| Internal | Sesi cookie (`access_token` + `refresh_token`) setelah login |
| Portal klien | Sesi cookie terpisah, terikat `client_id` |
| Integrasi server | Bearer token / API key dengan scope terbatas |

Header:

```http
Cookie: access_token=<token>       # untuk aplikasi web (HttpOnly)
Cookie: refresh_token=<token>      # untuk aplikasi web (HttpOnly)
X-Request-Id: <uuid>                # opsional, dibuat server bila kosong
Idempotency-Key: <uuid>             # wajib untuk operasi tulis tertentu
```

Metode autentikasi web saat ini:

- Login sukses mengembalikan pasangan token dan menyetel cookie.
- `access_token` berlaku 8 jam dan `refresh_token` berlaku 7 hari.
- `refresh_token` dirotasi pada setiap pemanggilan `/auth/refresh`.
- Pemakaian ulang refresh token menghasilkan `401 UNAUTHENTICATED` dan mencabut sesi.
- Sesi otomatis di-refresh saat token kedaluwarsa (halaman memanggil endpoint refresh).

## 3. Format respons

### 3.1 Sukses

```json
{
  "data": { "id": "uuid", "name": "PT Contoh" },
  "meta": { "request_id": "uuid" }
}
```

Daftar:

```json
{
  "data": [],
  "meta": {
    "page": 1,
    "page_size": 20,
    "total": 0,
    "request_id": "uuid"
  }
}
```

### 3.2 Error

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Nama klien wajib diisi.",
    "details": [
      { "field": "name", "message": "Nama klien wajib diisi." }
    ]
  },
  "meta": { "request_id": "uuid" }
}
```

Aturan pesan:

- `message` memakai Bahasa Indonesia yang mudah dimengerti.
- Jangan membocorkan detail internal, query, atau stack trace.
- `details` hanya diisi untuk kesalahan validasi per field.

## 4. Kode status dan error

| HTTP | Code | Arti |
| --- | --- | --- |
| 200 | `OK` | Berhasil |
| 201 | `CREATED` | Data dibuat |
| 204 | `NO_CONTENT` | Berhasil tanpa isi |
| 400 | `VALIDATION_ERROR` | Input tidak valid |
| 400 | `INVALID_RESET_CODE` | Kode verifikasi salah atau sudah kedaluwarsa |
| 400 | `PASSWORD_REUSED` | Kata sandi baru sama dengan kata sandi lama |
| 401 | `UNAUTHENTICATED` | Belum login atau sesi berakhir |
| 403 | `FORBIDDEN` | Tidak punya izin atau di luar scope |
| 404 | `NOT_FOUND` | Data tidak ditemukan |
| 409 | `CONFLICT` | Duplikat atau status tidak memungkinkan |
| 422 | `BUSINESS_RULE_VIOLATION` | Melanggar aturan bisnis |
| 429 | `RATE_LIMITED` | Terlalu banyak permintaan |
| 500 | `INTERNAL_ERROR` | Kesalahan server |

Contoh pesan:

| Kondisi | Pesan |
| --- | --- |
| Jurnal tidak seimbang | Total debit dan kredit harus sama. |
| Periode ditutup | Periode akuntansi sudah ditutup. Buka kembali periode untuk mencatat transaksi. |
| Akses klien | Anda tidak memiliki akses ke klien ini. |
| Duplikat nomor | Nomor invoice sudah digunakan. |
| Status tidak valid | SPT berstatus Disetujui tidak dapat diubah. |

## 5. Pagination, filter, dan urutan

Query parameter standar:

| Parameter | Default | Keterangan |
| --- | --- | --- |
| `page` | `1` | Halaman, mulai 1 |
| `page_size` | `20` | Maksimum 100 |
| `sort` | `created_at` | Nama kolom yang diizinkan |
| `order` | `desc` | `asc` atau `desc` |
| `q` | — | Pencarian teks |
| `status` | — | Filter status |

Filter khusus ditambahkan per endpoint, misalnya `company_id`, `period_id`, `date_from`, `date_to`.

## 6. Idempotency

Wajib untuk:

- `POST /api/v1/auth/login`
- `POST /journals/{id}/post`
- `POST /payments`
- `POST /tax/returns/{id}/submit`
- `POST /imports/{id}/confirm`
- seluruh endpoint pembayaran dan submission

Perilaku:

- Kunci yang sama dengan payload sama tidak membuat sesi duplikat. Sesi lama dicabut lalu sesi baru dibuat dengan token baru.
- Kunci yang sama dengan payload berbeda menghasilkan `409 CONFLICT`.
- Kunci login disimpan pada `sessions.idempotency_key_hash`.
- Logout bersifat idempoten alami: sesi yang sudah dicabut tidak diubah atau diaudit ulang, sehingga header tidak wajib.

## 7. Endpoint

### 7.1 Autentikasi

| Method | Endpoint | Fungsi |
| --- | --- | --- |
| POST | `/api/v1/auth/login` | Masuk. Wajib header `Idempotency-Key`. Sukses menyetel cookie `access_token` + `refresh_token` (HttpOnly). Jika MFA wajib, mengembalikan `mfaRequired: true` dan menyetel cookie tantangan `nalbook_mfa`. |
| POST | `/api/v1/auth/refresh` | Rotasi refresh token. Jika sesi belum lolos MFA atau peran baru mewajibkan MFA, mengembalikan `mfaRequired: true` dan menyetel cookie tantangan. |
| GET | `/api/v1/auth/me` | Profil dan permission user berdasarkan access token cookie |
| POST | `/api/v1/auth/logout` | Cabut sesi dan clear cookie. Idempoten; header `Idempotency-Key` tidak wajib. |
| POST | `/api/v1/auth/password/forgot` | Kirim OTP reset kata sandi ke email |
| POST | `/api/v1/auth/password/reset` | Verifikasi OTP dan simpan kata sandi baru |
| POST | `/api/v1/auth/password/change` | Ubah kata sandi pengguna yang sedang masuk (kata sandi saat ini + kata sandi baru) |
| POST | `/api/v1/auth/mfa/verify` | Verifikasi kode autentikator dari cookie tantangan, lalu set cookie sesi |
| GET | `/api/v1/auth/mfa/setup` | Ambil atau buat secret + URI `otpauth://` untuk aktivasi MFA |
| POST | `/api/v1/auth/mfa/enable` | Aktifkan MFA dengan verifikasi kode |
| DELETE | `/api/v1/auth/mfa` | Nonaktifkan MFA (kata sandi + kode); ditolak jika peran mewajibkan MFA |

Respons login menyimpan token dalam cookie dan mengembalikan objek `user` (tanpa token mentah).

#### Reset kata sandi

Permintaan kode:

```json
{ "email": "nama@email.com" }
```

Respons `200` selalu generik agar keberadaan akun tidak terbaca:

```json
{
  "data": { "message": "Jika email terdaftar, kode verifikasi telah dikirim." },
  "meta": { "request_id": "uuid" }
}
```

Reset:

```json
{
  "email": "nama@email.com",
  "code": "123456",
  "password": "kata-sandi-baru"
}
```

OTP 6 digit berlaku 10 menit, maksimal 5 percobaan, dan seluruh sesi dicabut setelah reset berhasil. Detail ada di `docs/feat/PasswordReset.md`.

### 7.2 Klien dan perusahaan

| Method | Endpoint | Fungsi |
| --- | --- | --- |
| GET | `/clients` | Daftar klien |
| POST | `/clients` | Buat klien |
| GET | `/clients/{id}` | Detail klien |
| PATCH | `/clients/{id}` | Ubah klien |
| POST | `/clients/{id}/archive` | Arsipkan klien |
| GET | `/clients/{id}/companies` | Daftar perusahaan klien |
| GET | `/companies` | Daftar perusahaan |
| POST | `/companies` | Buat perusahaan |
| GET | `/companies/{id}` | Detail perusahaan |
| PATCH | `/companies/{id}` | Ubah perusahaan |
| POST | `/companies/{id}/archive` | Arsipkan perusahaan |
| GET | `/clients/{id}/assignments` | Daftar penugasan |
| POST | `/clients/{id}/assignments` | Tugaskan konsultan |
| DELETE | `/clients/{id}/assignments/{assignmentId}` | Cabut penugasan |
| GET | `/consultants` | Daftar pengguna yang dapat ditugaskan |

### 7.3 Engagement

| Method | Endpoint | Fungsi |
| --- | --- | --- |
| GET | `/engagements` | Daftar engagement |
| POST | `/engagements` | Buat engagement |
| GET | `/engagements/{id}` | Detail engagement |
| PATCH | `/engagements/{id}` | Ubah engagement |
| POST | `/engagements/{id}/assignments` | Tambah penugasan |
| DELETE | `/engagements/{id}/assignments/{userId}` | Hapus penugasan |
| GET | `/engagements/{id}/progress` | Progres pekerjaan |

### 7.4 Akuntansi

| Method | Endpoint | Fungsi |
| --- | --- | --- |
| GET | `/companies/{id}/accounts` | Daftar COA |
| POST | `/companies/{id}/accounts` | Buat akun |
| PATCH | `/accounts/{id}` | Ubah akun |
| GET | `/companies/{id}/accounting-periods` | Daftar periode |
| POST | `/companies/{id}/accounting-periods/{periodId}/close` | Tutup periode |
| POST | `/companies/{id}/accounting-periods/{periodId}/reopen` | Buka periode |
| GET | `/journals` | Daftar jurnal |
| POST | `/journals` | Buat jurnal |
| GET | `/journals/{id}` | Detail jurnal |
| PATCH | `/journals/{id}` | Ubah jurnal draf |
| POST | `/journals/{id}/post` | Posting jurnal |
| POST | `/journals/{id}/reverse` | Buat jurnal reversal |
| GET | `/accounting/general-ledger` | Buku besar |
| GET | `/accounting/trial-balance` | Neraca saldo |
| GET | `/accounting/statements` | Laporan keuangan |

Filter wajib untuk endpoint laporan: `company_id`, `period_id` atau `date_from`/`date_to`.

Contoh payload jurnal:

```json
{
  "company_id": "uuid",
  "period_id": "uuid",
  "date": "2026-11-27",
  "description": "Penjualan jasa",
  "lines": [
    { "account_id": "uuid", "debit": "1000000.00", "credit": "0.00" },
    { "account_id": "uuid", "debit": "0.00", "credit": "1000000.00" }
  ]
}
```

### 7.5 Faktur dan pembayaran

| Method | Endpoint | Fungsi |
| --- | --- | --- |
| GET | `/companies/{id}/customers` | Daftar pelanggan |
| POST | `/companies/{id}/customers` | Buat pelanggan |
| GET | `/companies/{id}/suppliers` | Daftar pemasok |
| POST | `/companies/{id}/suppliers` | Buat pemasok |
| GET | `/sales-invoices` | Daftar invoice penjualan |
| POST | `/sales-invoices` | Buat invoice penjualan |
| GET | `/sales-invoices/{id}` | Detail invoice |
| POST | `/sales-invoices/{id}/post` | Posting invoice ke jurnal |
| GET | `/purchase-invoices` | Daftar invoice pembelian |
| POST | `/purchase-invoices` | Buat invoice pembelian |
| POST | `/purchase-invoices/{id}/post` | Posting invoice pembelian |
| GET | `/payments` | Daftar pembayaran |
| POST | `/payments` | Catat pembayaran |
| POST | `/payments/{id}/void` | Batalkan pembayaran |

### 7.6 Import Excel/CSV

| Method | Endpoint | Fungsi |
| --- | --- | --- |
| POST | `/imports` | Unggah file |
| GET | `/imports` | Riwayat import |
| GET | `/imports/{id}` | Status dan ringkasan |
| GET | `/imports/{id}/rows` | Baris hasil parsing |
| POST | `/imports/{id}/confirm` | Konfirmasi dan posting |

Aturan: `confirm` wajib idempotent dan gagal seluruhnya bila ada baris tidak valid, kecuali opsi `skip_invalid=true` dikirim secara eksplisit.

### 7.7 Konfigurasi pajak

| Method | Endpoint | Fungsi |
| --- | --- | --- |
| GET | `/tax/types` | Daftar jenis pajak |
| GET | `/tax/objects` | Daftar objek pajak |
| GET | `/companies/{id}/tax-profile` | Profil pajak perusahaan |
| PUT | `/companies/{id}/tax-profile` | Ubah profil pajak |
| GET | `/tax/rules` | Daftar aturan |
| POST | `/tax/rules` | Buat aturan draf |
| GET | `/tax/rules/{id}` | Detail aturan |
| PATCH | `/tax/rules/{id}` | Ubah aturan draf |
| POST | `/tax/rules/{id}/activate` | Aktifkan aturan |
| POST | `/tax/rules/{id}/retire` | Pensiunkan aturan |
| GET | `/companies/{id}/tax-configurations` | Konfigurasi pajak perusahaan |

Aturan yang sudah dipakai kalkulasi tidak boleh diubah; buat versi baru.

### 7.8 Masa pajak dan kalkulasi

| Method | Endpoint | Fungsi |
| --- | --- | --- |
| GET | `/tax/periods` | Daftar masa pajak |
| POST | `/companies/{id}/tax-periods` | Buka masa pajak |
| POST | `/tax/periods/{id}/close` | Tutup masa pajak |
| POST | `/tax/calculations` | Hitung pajak |
| GET | `/tax/calculations/{id}` | Detail hasil kalkulasi |
| POST | `/tax/calculations/{id}/approve` | Setujui hasil |
| POST | `/tax/calculations/{id}/recalculate` | Hitung ulang sebagai versi baru |

Contoh payload:

```json
{
  "company_id": "uuid",
  "tax_period_id": "uuid",
  "tax_object_id": "uuid",
  "source_type": "sales_invoice",
  "source_id": "uuid",
  "inputs": {
    "tax_base": "1000000.00",
    "counterparty_npwp": "00.000.000.0-000.000"
  }
}
```

Respons menyertakan `rule_version`, `input_snapshot`, `result_snapshot`, dan `calculated_at`.

### 7.9 PPh dan PPN

| Method | Endpoint | Fungsi |
| --- | --- | --- |
| GET | `/tax/pph/withholding-documents` | Daftar bukti potong |
| POST | `/tax/pph/withholding-documents` | Buat bukti potong |
| GET | `/tax/pph/withholding-documents/{id}` | Detail bukti potong |
| GET | `/tax/pph/employees` | Data pegawai PPh 21 |
| POST | `/tax/pph/employees` | Tambah pegawai |
| GET | `/tax/ppn/invoices` | Daftar faktur pajak |
| POST | `/tax/ppn/invoices` | Buat faktur pajak |
| POST | `/tax/ppn/invoices/{id}/cancel` | Batalkan faktur |
| POST | `/tax/ppn/invoices/{id}/correct` | Koreksi faktur |
| GET | `/tax/ppn/summary` | Rekap PPN per masa |
| GET | `/tax/pph/summary` | Rekap PPh per masa |
| GET | `/tax/payments` | Daftar pembayaran pajak |
| POST | `/tax/payments` | Catat pembayaran pajak |
| GET | `/tax/adjustments` | Daftar koreksi |
| POST | `/tax/adjustments` | Buat koreksi |

### 7.10 Rekonsiliasi fiskal

| Method | Endpoint | Fungsi |
| --- | --- | --- |
| GET | `/fiscal/reconciliations` | Daftar rekonsiliasi |
| POST | `/fiscal/reconciliations` | Buat rekonsiliasi |
| GET | `/fiscal/reconciliations/{id}` | Detail rekonsiliasi |
| PATCH | `/fiscal/reconciliations/{id}` | Ubah draf |
| POST | `/fiscal/reconciliations/{id}/adjustments` | Tambah koreksi |
| DELETE | `/fiscal/adjustments/{id}` | Hapus koreksi draf |
| GET | `/fiscal/losses` | Daftar kompensasi kerugian |
| POST | `/fiscal/reconciliations/{id}/calculate` | Hitung penghasilan kena pajak |
| POST | `/fiscal/reconciliations/{id}/approve` | Setujui rekonsiliasi |

### 7.11 Pelaporan dan pengiriman SPT

| Method | Endpoint | Fungsi |
| --- | --- | --- |
| GET | `/tax/returns` | Daftar SPT |
| POST | `/tax/returns` | Buat SPT |
| GET | `/tax/returns/{id}` | Detail SPT |
| PATCH | `/tax/returns/{id}` | Ubah SPT draf |
| POST | `/tax/returns/{id}/review` | Kirim ke tinjauan |
| POST | `/tax/returns/{id}/approve` | Setujui SPT |
| POST | `/tax/returns/{id}/reject` | Tolak SPT |
| POST | `/tax/returns/{id}/submit` | Kirim ke DJP/PJAP |
| GET | `/tax/returns/{id}/submissions` | Riwayat pengiriman |
| GET | `/tax/returns/{id}/versions` | Riwayat versi |
| GET | `/tax/reports/summary` | Rekap pajak |
| GET | `/tax/reports/position` | Posisi pajak |

Transisi status:

```text
draft → prepared → reviewed → approved → submitted → accepted | rejected
```

`submitted` dan `accepted` adalah status berbeda dan wajib memiliki bukti masing-masing.

#### 7.11.1 Pembuatan ID Billing & BPE

| Method | Endpoint | Fungsi |
| --- | --- | --- |
| POST | `/tax/returns/{id}/billing-id` | Buat ID Billing untuk SPT |
| POST | `/tax/returns/{id}/submit` | Kirim SPT dengan ID Billing ke DJP |
| GET | `/tax/returns/{id}/bpe` | Ambil BPE / bukti penerimaan elektronik |

Aturan:

- Setiap SPT Tahunan OP/BADAN wajib memiliki ID Billing sebelum dikirim ke DJP.
- `submit` wajib idempotency dan memakai outbox.
- BPE disimpan sebagai dokumen setelah pelaporan berhasil; status `Completed` hanya setelah BPE valid.

### 7.12 Dokumen

| Method | Endpoint | Fungsi |
| --- | --- | --- |
| GET | `/documents` | Daftar dokumen |
| POST | `/documents` | Unggah dokumen |
| GET | `/documents/{id}` | Metadata dokumen |
| GET | `/documents/{id}/download` | URL unduhan bertanda tangan |
| POST | `/documents/{id}/versions` | Unggah versi baru |
| PATCH | `/documents/{id}` | Ubah metadata |
| POST | `/documents/{id}/relations` | Hubungkan ke entitas |
| DELETE | `/documents/{id}/relations/{relationId}` | Lepas relasi |

### 7.13 Tugas dan kalender

| Method | Endpoint | Fungsi |
| --- | --- | --- |
| GET | `/tasks` | Daftar tugas |
| POST | `/tasks` | Buat tugas |
| PATCH | `/tasks/{id}` | Ubah tugas |
| POST | `/tasks/{id}/complete` | Selesaikan tugas |
| GET | `/calendar/deadlines` | Daftar jatuh tempo |
| GET | `/calendar/workload` | Beban kerja konsultan |

### 7.14 Audit dan administrasi

> Manajemen pengguna dan peran saat ini memakai Server Action di `/pengaturan/pengguna` dan `/pengaturan/peran`. Endpoint REST di bawah adalah rencana untuk modul administrasi.

| Method | Endpoint | Fungsi |
| --- | --- | --- |
| GET | `/users` | Daftar pengguna |
| POST | `/users` | Buat pengguna |
| PATCH | `/users/{id}` | Ubah pengguna |
| POST | `/users/{id}/deactivate` | Nonaktifkan pengguna |
| GET | `/roles` | Daftar peran |
| POST | `/roles` | Buat peran |
| PUT | `/roles/{id}/permissions` | Atur permission |
| GET | `/permissions` | Daftar permission |
| GET | `/audit-logs` | Riwayat audit |
| GET | `/settings` | Konfigurasi organisasi |
| PUT | `/settings` | Ubah konfigurasi |

### 7.15 Integrasi

| Method | Endpoint | Fungsi |
| --- | --- | --- |
| GET | `/integrations/connections` | Daftar koneksi |
| POST | `/integrations/connections` | Simpan koneksi |
| POST | `/integrations/connections/{id}/test` | Uji koneksi |
| GET | `/integrations/jobs` | Daftar job |
| GET | `/integrations/jobs/{id}` | Detail job |
| POST | `/integrations/jobs/{id}/retry` | Ulangi job gagal |

## 8. Keamanan akses

- Setiap endpoint memeriksa permission, lalu scope klien/perusahaan.
- `403` dipakai ketika user tidak berhak, termasuk ketika data ada tetapi di luar scope.
- Jangan mengembalikan data klien lain dalam pesan error.
- Endpoint portal memakai sesi portal; token internal tidak berlaku.
- Rate limit: 60 permintaan/menit per user untuk endpoint baca, 20/menit untuk endpoint tulis.

## 9. Versi dan deprecation

- Perubahan aditif boleh tanpa versi baru.
- Perubahan yang merusak wajib `/api/v2`.
- Endpoint deprecated diberi header `Deprecation` dan `Sunset`, serta masa transisi minimal 3 bulan.
- Perubahan kontrak wajib memperbarui dokumen ini dan test kontrak.
