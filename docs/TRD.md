# TRD — Technical Requirements Document

Status: draft
Versi: 1.0
Terakhir diperbarui: 2026-11-27
Terkait: [PRD](./PRD.md) · [ERD](./ERD.md) · [API](./API.md) · [DESIGN](./DESIGN.md)

## 1. Tujuan

Dokumen ini menjelaskan cara nalbook dibangun: stack, arsitektur, batas modul, keamanan, pengujian, dan deployment. Requirement produk tetap mengacu pada `docs/PRD.md`.

Ruang lingkup: aplikasi internal kantor konsultan pajak, banyak klien dan perusahaan, dengan portal klien terbatas. Bukan SaaS multi-tenant publik.

## 2. Keputusan teknis

| Area | Keputusan | Alasan |
| --- | --- | --- |
| Bahasa | TypeScript strict | Konsistensi frontend dan backend |
| Framework | Next.js 16 App Router | Satu runtime untuk UI, Server Actions, dan API |
| UI | Tailwind CSS 4 + komponen lokal | Ringan, tanpa library UI besar |
| Database | PostgreSQL 16+ | Konsistensi relasional dan transaksi atomik |
| ORM | Drizzle ORM | Tipe aman, SQL eksplisit, migrasi sederhana |
| Validasi | Zod | Skema yang sama untuk form dan API |
| Auth | PostgreSQL + SQL + HMAC-SHA256 | Kontrol sesi dan pencabutan akses |
| Email | Nodemailer + SMTP | Tidak terikat vendor; kredensial di environment |
| File | S3-compatible object storage | Dokumen tidak disimpan di filesystem aplikasi |
| Async | Transactional outbox + worker | Proses eksternal tidak memblokir transaksi |
| Logging | Structured JSON log + request ID | Penelusuran error dan audit operasional |
| Testing | Vitest + Playwright | Unit/integration dan end-to-end |
| Deployment | Node.js runtime, container | Kontrol penuh atas worker dan koneksi database |

Catatan: dependency cache terpusat (Redis) tidak digunakan pada MVP ini; cache hanya ditambahkan bila dibutuhkan.

Keputusan yang dapat ditinjau ulang: pilihan ORM, penyedia object storage, dan penyedia antrean. Perubahan wajib dicatat di dokumen ini.

## 3. Arsitektur

Pendekatan: **modular monolith**. Satu aplikasi, batas modul jelas, tanpa pemanggilan lintas modul yang tidak terkendali.

```text
Browser (internal & portal)
        |
        v
Next.js App Router
  ├─ Server Components (baca data)
  ├─ Server Actions (form internal)
  └─ Route Handlers /api/v1 (kontrak eksternal)
        |
        v
Service layer per domain
        |
        ├─ PostgreSQL (data utama)
        ├─ Object storage (dokumen)
        └─ Outbox → Worker → DJP/PJAP, notifikasi
```

Prinsip:

1. UI tidak mengakses database langsung; selalu lewat query/service.
2. Route Handler hanya menangani HTTP: autentikasi, validasi, pemanggilan service, format respons.
3. Aturan bisnis berada di service domain, bukan di komponen atau route.
4. Setiap operasi tulis yang menyentuh jurnal, pajak, atau pembayaran dibungkus satu transaksi database.
5. Proses eksternal memakai outbox; kegagalan pihak ketiga tidak membatalkan transaksi internal.

## 4. Struktur repository

```text
nalbook/
├── app/
│   ├── (auth)/                  # login, logout, lupa kata sandi
│   ├── (internal)/              # area staf kantor
│   │   ├── klien/
│   │   ├── perusahaan/
│   │   ├── engagement/
│   │   ├── pembukuan/
│   │   ├── pajak/
│   │   ├── laporan/
│   │   ├── dokumen/
│   │   └── pengaturan/
│   ├── (pelaporan)              # SPT Tahunan OP/Badan
│   ├── (portal/)                # area klien (tidak diimplementasikan MVP)
│   └── api/v1/                  # Route Handlers
├── components/
│   ├── ui/                      # komponen dasar
│   ├── form/                    # input, picker, validasi
│   └── layout/                  # sidebar, header, breadcrumb
├── lib/
│   ├── db/
│   │   ├── schema/              # definisi Drizzle per domain
│   │   └── queries/             # query baca
│   ├── auth/                    # sesi, RBAC, scope
│   ├── services/                # aturan bisnis per domain
│   ├── tax/
│   │   ├── engine/              # evaluator, versioning, snapshot
│   │   ├── pph21/
│   │   ├── pph23/
│   │   ├── pph-final/
│   │   └── ppn/
│   ├── validators/              # skema Zod
│   ├── storage/                 # adapter object storage
│   ├── outbox/                  # publish & worker
│   └── utils/                   # uang, tanggal, format
├── drizzle/                     # migration & seed
├── docs/
├── tests/
└── AGENTS.md
```

Aturan penamaan folder UI memakai Bahasa Indonesia; nama variabel, tipe, dan tabel memakai Bahasa Inggris agar konsisten dengan domain internasional.

## 5. Batas modul

| Modul | Tanggung jawab | Tidak boleh |
| --- | --- | --- |
| `identity` | User, role, permission, sesi | Menghitung pajak |
| `client` | Client, company, branch, assignment | Menghitung pajak |
| `import` | Staging, validasi, posting Excel/CSV | Menentukan aturan pajak |
| `fiscal_report` | Neraca & Laba Rugi, koreksi fiskal | Mengirim SPT |
| `tax_engine` | Aturan pajak, kalkulasi, snapshot | Memposting jurnal |
| `spt` | SPT Tahunan OP/Badan, status, BPE | Menyimpan file dokumen |
| `document` | Metadata dan penyimpanan dokumen | Mengubah angka transaksi |
| `workflow` | Review, approval, transisi status | Menghitung nominal |
| `integration` | Adapter DJP/PJAP, job, log | Menentukan aturan pajak |
| `audit` | Audit log dan riwayat | Menghapus data |

Ketergantungan searah: `identity` → `client` → `import` → `fiscal_report` → `tax_engine` → `spt` → `document` → `integration`. Modul hilir boleh membaca modul hulu lewat service; modul hulu tidak bergantung pada modul hilir.

## 6. Autentikasi, otorisasi, dan scope

Tiga lapisan akses, sesuai PRD bagian 2.1:

1. **Role permission** — aksi yang boleh dilakukan (`client.read`, `journal.post`, `tax_return.approve`).
2. **Client assignment** — klien yang boleh diakses user.
3. **Data scope** — perusahaan, cabang, atau periode yang boleh diakses.

Aturan implementasi:

- Permission disimpan sebagai kode stabil, bukan teks bebas.
- Setiap query data klien wajib melewati helper scope; tidak boleh memfilter hanya di UI.
- `organization_id` selalu disertakan pada entitas utama.
- Portal klien memakai sesi dan role terpisah (`client_viewer`, `client_uploader`) yang terikat ke satu atau beberapa `client_id`.
- Pemisahan tugas (maker-checker) diterapkan pada approval: penyusun tidak boleh menyetujui pekerjaannya sendiri bila kebijakan aktif.
- Sesi dapat dicabut; perubahan role berlaku pada permintaan berikutnya.
- MFA diwajibkan untuk role dengan akses approval dan administrasi.
- Reset kata sandi memakai OTP 6 digit yang dikirim ke email, disimpan sebagai hash, dan mencabut seluruh sesi setelah berhasil.

## 7. Data dan transaksi

- Semua nominal memakai `NUMERIC(18,2)` atau presisi lebih tinggi bila diperlukan; tidak pernah `FLOAT`.
- Jurnal memakai double-entry. Posting hanya boleh jika total debit = total kredit dan minimal dua baris.
- Posting jurnal, pembuatan kewajiban pajak, dan pencatatan sumber dilakukan dalam satu transaksi database.
- Jurnal `posted` tidak dapat dihapus; koreksi memakai reversal atau adjustment.
- Periode akuntansi yang ditutup menolak transaksi baru tanpa proses buka kembali yang terotorisasi.
- Setiap operasi posting/pembayaran/submission menerima `Idempotency-Key`.
- Data historis pajak menyimpan snapshot input, output, versi aturan, dan waktu kalkulasi.
- Relasi antar-entitas dalam satu perusahaan diperkuat dengan composite foreign key bila memungkinkan.

## 8. Tax Engine

Tax Engine bersifat generik; aturan spesifik berada di modul pajak masing-masing.

Alur kalkulasi:

```text
Input transaksi
  → tentukan tax object
  → pilih tax rule yang berlaku pada tanggal transaksi
  → evaluasi kondisi
  → hitung komponen (base, rate, amount)
  → simpan snapshot input, output, rule version
```

Ketentuan:

- `tax_rules` memiliki `effective_from`, `effective_to`, dan versi unik per tax object.
- Evaluator mendukung tarif tetap, bertingkat, dan bersyarat.
- Perubahan aturan tidak mengubah hasil kalkulasi yang sudah approved.
- Setiap hasil wajib dapat ditelusuri ke transaksi sumber dan referensi regulasi.
- Perhitungan uang memakai presisi desimal; pembulatan ditentukan per jenis pajak dan diuji dengan golden test.
- Modul `pph21`, `pph23`, `pph-final`, dan `ppn` berisi aturan spesifik; tidak ada satu file kalkulator untuk semua pajak.

## 9. Import Excel/CSV

Import adalah fitur inti, bukan tambahan.

Alur:

```text
Upload → simpan file asli → parsing ke staging → validasi baris
       → pratinjau hasil → konfirmasi user → posting atomik → arsip
```

Aturan:

- File asli disimpan di object storage dan direferensikan oleh `import_jobs`.
- Baris hasil parsing disimpan di `import_rows` beserta status validasi dan pesan error.
- Baris gagal tidak boleh diposting sebagian tanpa persetujuan; default adalah all-or-nothing per batch.
- Duplikat dideteksi berdasarkan hash file dan kunci bisnis (misalnya nomor invoice).
- Import tidak boleh membuat jurnal yang tidak seimbang.
- Riwayat import dapat dilihat dan diunduh kembali.

## 10. Portal klien (tidak diimplementasikan MVP)

Portal klien dihapus dari scope MVP. Alur kerja ini dikelola oleh staff/konsultan di dalam aplikasi, dengan client hanya memberikan dokumen dan konfirmasi di luar sistem. Jika dibutuhkan di masa depan, fitur ini dapat ditambahkan pada versi berikutnya.

Catatan: PRD §12 menyebutkan bahwa akses klien dan portal dilarang dalam versi ini.

## 11. Keamanan

| Area | Kontrol |
| --- | --- |
| Password | Hash Argon2id, kebijakan panjang minimal, rotasi sesi |
| Sesi | Cookie `HttpOnly`, `Secure`, `SameSite=Lax`, batas waktu |
| Otorisasi | Permission + scope di server, bukan hanya UI |
| Input | Validasi Zod, sanitasi, pembatasan ukuran upload |
| Dokumen | Object storage privat, signed URL, antivirus scan |
| Rahasia | Environment/secret manager, tidak pernah di repo |
| Integrasi | Kredensial terenkripsi, rotasi berkala |
| Email | SMTP dengan TLS, kredensial di environment, OTP berumur pendek dan disimpan sebagai hash |
| Audit | Log perubahan penting tanpa data sensitif berlebihan |
| Backup | Harian, terenkripsi, uji restore berkala |
| Transport | HTTPS wajib |

## 12. Observability dan performa

- Log JSON terstruktur dengan `request_id`, `user_id`, `company_id`, dan durasi.
- Metrik: latency API, error rate, jumlah job gagal, umur outbox.
- Target awal p95 API internal < 500 ms (diuji dengan load test, bukan jaminan).
- Query daftar memakai pagination; index wajib untuk kolom filter dan foreign key.
- Cache hanya untuk data referensi yang jarang berubah; data transaksi tidak di-cache tanpa strategi invalidasi.
- Job gagal masuk retry dengan backoff dan batas percobaan; setelah batas tercapai, masuk status `failed` yang dapat ditinjau.

## 13. Testing

| Jenis | Cakupan |
| --- | --- |
| Unit | Tax engine, pembulatan, validasi jurnal, aturan status |
| Integration | Posting jurnal, kalkulasi + snapshot, import, approval |
| Contract | Route Handler sesuai `docs/API.md` |
| E2E | Alur klien → transaksi → jurnal → pajak → laporan → review |
| Golden test | Kasus pajak resmi per jenis dan periode |
| Security | Uji akses lintas klien dan lintas perusahaan |

Aturan: setiap bug perpajakan yang diperbaiki wajib menambah test regresi.

## 14. Deployment dan environment

| Environment | Fungsi |
| --- | --- |
| `development` | Lokal, data contoh |
| `staging` | Uji integrasi dan UAT |
| `production` | Operasional kantor |

- Runtime Node.js; build Next.js standar; worker dijalankan sebagai proses terpisah.
- Migrasi database dijalankan terkontrol sebelum aplikasi versi baru aktif.
- Environment variable wajib divalidasi saat startup.
- Fitur reset kata sandi membutuhkan `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`, dan `EMAIL_FROM`.
- Rollback aplikasi tidak boleh membutuhkan rollback data yang merusak audit trail.
- Log dan metrik dikirim ke penyimpanan terpusat.

## 15. Risiko teknis

| Risiko | Mitigasi |
| --- | --- |
| Perubahan regulasi | Versioning aturan dan review ahli pajak |
| Kesalahan kalkulasi | Golden test dan snapshot hasil |
| Data lintas klien bocor | Scope helper, uji keamanan, audit akses |
| Integrasi DJP berubah | Adapter dan outbox |
| Jurnal tidak seimbang | Validasi dan transaksi database |
| Import data kotor | Staging, pratinjau, validasi per baris |
| Beban query laporan | Index, pagination, dan query agregasi terukur |

## 16. Dokumen terkait

- Requirement produk: [PRD](./PRD.md)
- Rancangan data: [ERD](./ERD.md)
- Kontrak API: [API](./API.md)
- Panduan UI: [DESIGN](./DESIGN.md)
- Detail fitur: [feat/_INDEX.md](./feat/_INDEX.md)
