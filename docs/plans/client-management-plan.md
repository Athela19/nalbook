# Client Management — Implementation Plan

Status: `review`
Modul PRD: FR-01
Terakhir diperbarui: 2026-12-05
Pemilik: Senior Software Architect / Senior Full-Stack Engineer
Referensi: `docs/PRD.md` · `docs/TRD.md` · `docs/ERD.md` · `docs/API.md` · `docs/DESIGN.md` · `docs/feat/ClientManagement.md`

> Dokumen ini adalah rencana. Implementasi MVP sudah berjalan dan status fitur mengikuti `docs/feat/02-ClientManagement.md`. Pengujian otomatis tetap menjadi pekerjaan lanjutan.

---

## 1. Executive Summary

Client Management adalah modul bisnis pertama setelah fondasi Identity. Modul ini menjadi hulu bagi Engagement, Accounting, Tax, Document, dan Portal Klien, sehingga kesalahan model akses atau skema di sini akan terbawa ke seluruh sistem.

Temuan utama:

1. **Fondasi autentikasi sudah berjalan**, tetapi otorisasi baru sebagian. `requirePermission` ada untuk halaman, namun belum ada helper otorisasi untuk Route Handler dan belum ada **client-level scope**.
2. **Tabel `clients` sudah ada** (migrasi `0003_client_portal.sql`), tetapi `companies`, `branches`, dan `client_assignments` belum ada.
3. **Belum ada service layer domain**, belum ada Route Handler bisnis, dan belum ada test otomatis.
4. **Dokumentasi tidak sepenuhnya sesuai repository**: TRD menyebut Drizzle ORM, repository memakai `pg` mentah; DESIGN menyebut `components/form/input.tsx` yang sudah pindah ke `components/ui/input.tsx`.
5. **Scope akses adalah risiko terbesar**. Tanpa helper scope yang dipakai semua query, data lintas klien berpotensi bocor.

Rekomendasi: selesaikan **Foundation Authorization** (Phase 1) sebelum membuat halaman atau API Client Management. Bangun Client → Company → Assignment dalam satu service layer yang dipakai bersama oleh Route Handler dan Server Action.

---

## 2. Current Repository Analysis

### 2.1 Stack aktual

| Area | Kondisi aktual | Catatan |
| --- | --- | --- |
| Framework | Next.js `16.4.6` App Router, React `19.3.0` | Server Component sebagai default |
| Bahasa | TypeScript `5`, `strict: true` | Path alias `@/*` ke root |
| Styling | Tailwind CSS `4.3.3` via `@tailwindcss/turbopack` | Tanpa library UI eksternal |
| Ikon | `lucide-react` `1.83.0` | Sudah dipakai di sidebar dan input password |
| Database | PostgreSQL via `pg` `8.23.1` | **Bukan Drizzle ORM** |
| Migrasi | SQL manual `db/migrations/*.sql` + `scripts/migrate.ts` | Idempotent per file, dicatat di `_migrations` |
| Validasi | Zod `4.6.7` | Memakai opsi `{ error: ... }` khas Zod v4 |
| Auth | Custom: cookie + HMAC token + Argon2id | Tanpa Auth.js |
| Testing | **Belum ada** | Tidak ada Vitest/Playwright, tidak ada folder `tests/` |
| ORM/schema | Tidak ada folder `lib/db/schema`, `drizzle/`, atau `lib/services` | Struktur di TRD belum terwujud |

### 2.2 Struktur frontend

```text
app/
├── (auth)/masuk, lupa-kata-sandi
├── (internal)/dasbor
├── (internal)/pengaturan/peran        # role management (baru)
├── (portal)/portal
├── actions/logout.ts
└── api/v1/auth/*
```

- Halaman internal memanggil `requireInternalUser()` / `requirePermission()` lalu merender `AppShell` secara eksplisit. Belum ada `app/(internal)/layout.tsx`.
- Form interaktif memakai pola `"use client"` + `useActionState` + Server Action + toast.
- `components/ui`: `alert` (termasuk `ToastProvider`), `button`, `card`, `input`, `logo`.
- `components/layout`: `appshell`, `navbar`, `sidebar`.
- Belum ada komponen `table`, `select`, `textarea`, `badge`, `tabs`, `pagination`, `empty-state`, `dialog`.
- Sidebar sudah memiliki tautan `/klien` dan `/perusahaan`, tetapi halamannya belum ada.

### 2.3 Struktur backend

- Route Handler hanya tersedia untuk auth di `app/api/v1/auth/*`.
- Service domain berada di `lib/auth/*` (session, roles, password reset, audit).
- Belum ada konvensi resmi untuk service domain non-auth; belum ada folder `lib/clients`.
- `lib/api/response.ts` menyediakan `apiOk(data, status)` dan `apiError(code, message, status, details)`.
- Helper tersebut **belum mendukung meta pagination** dan belum meneruskan `X-Request-Id`.
- `lib/auth/errors.ts` hanya punya `AuthError` (`code`, `message`, `status`). Belum ada error domain umum.
- `lib/auth/audit.ts` menyediakan `writeAudit` dan `countAudit`; belum ada helper diff before/after.

### 2.4 Database aktual (hasil verifikasi)

| Tabel | Status | Catatan |
| --- | --- | --- |
| `organizations` | Ada | 1 organisasi (`nalbook`) |
| `users` | Ada | `role_id` tunggal (hasil penyederhanaan RBAC) |
| `roles` | Ada | `permissions jsonb`, `UNIQUE(code)` |
| `sessions` | Ada | Multi-sesi, rotasi token |
| `refresh_tokens` | Ada | Rantai rotasi + deteksi reuse |
| `clients` | **Ada** | `client_code`, `client_type`, `name`, `npwp`, `nik`, `address`, `contact_person`, `phone`, `email`, `status`, `assigned_consultant_id` |
| `client_users` | Ada | Akun portal, bukan penugasan staf |
| `audit_logs` | Ada | `id bigserial`, `entity_id text`, `changes jsonb` |
| `companies` | **Belum ada** |  |
| `branches` | **Belum ada** |  |
| `client_assignments` | **Belum ada** | Hanya ada di PRD/ERD/feat, bukan di database |

Constraint `clients` yang sudah aktif:

- `UNIQUE(organization_id, client_code)` — sesuai `BR-001`.
- `CHECK client_type IN ('individual','corporate')`.
- `CHECK status IN ('active','archived')`.
- FK `organization_id` → `organizations` (`ON DELETE RESTRICT`).
- FK `assigned_consultant_id` → `users` (`ON DELETE SET NULL`).
- Index: `clients_organization_idx`, `clients_consultant_idx`.

### 2.5 Pola autentikasi dan sesi

- Cookie `access_token` + `refresh_token`, HttpOnly, SameSite=Lax.
- Access 8 jam, refresh 7 hari, absolut 30 hari.
- `sessions` menyimpan hash access token; `refresh_tokens` menyimpan rantai rotasi dan mendeteksi reuse.
- `proxy.ts` hanya memeriksa **keberadaan cookie** pada `/dasbor/*` dan `/portal/*`; validitas sesi diperiksa di server component/route.
- `AuthUser` berisi `id`, `organizationId`, `name`, `email`, `userType`, `mustChangePassword`, `roles[]`, `permissions[]`.
- `requireInternalUser`, `requireClientUser`, dan `requirePermission` tersedia di `lib/auth/current.ts`.
- Login dan refresh memuat ulang permission dari database, sehingga perubahan role berlaku pada permintaan berikutnya.

### 2.6 RBAC aktual

- Katalog permission ada di `lib/auth/permissions.ts` (18 kode).
- Kode yang relevan: `client.read`, `client.write`, `engagement.read`, `document.read`.
- **Belum ada** permission untuk menugaskan konsultan.
- **Belum ada** permission/penanda untuk melihat seluruh klien organisasi.
- Role bersifat global (satu organisasi), satu user satu role.
- Halaman `/pengaturan/peran` memakai `requirePermission("role.manage")` dan memeriksa ulang izin di setiap Server Action.

### 2.7 API, error, dan validasi aktual

- Format respons sukses: `{ data, meta: { request_id } }`; error: `{ error: { code, message, details? }, meta }`.
- `apiOk`/`apiError` membuat `request_id` baru dan **tidak** membaca `X-Request-Id`.
- Belum ada helper pagination (`page`, `page_size`, `total`).
- Pola error: `try/catch` + `AuthError` → `apiError`, selain itu `INTERNAL_ERROR`.
- Validasi Zod dilakukan di Route Handler/Server Action sebelum memanggil service.
- `requestMeta(headers)` mengekstrak IP, user agent, dan request ID.

### 2.8 Kesenjangan yang harus diketahui

| ID | Kesenjangan | Dampak | Prioritas |
| --- | --- | --- | --- |
| G-01 | Belum ada helper autentikasi/otorisasi untuk Route Handler | API bisnis rawan lupa cek sesi/izin | P0 |
| G-02 | Belum ada helper client scope | Potensi kebocoran data lintas klien (IDOR) | P0 |
| G-03 | Belum ada tabel `client_assignments` | BR-013 tidak dapat ditegakkan | P0 |
| G-04 | Belum ada permission assignment dan scope-all | Otorisasi bergantung pada nama role | P0 |
| G-05 | Belum ada tabel `companies` | Company Management tidak bisa dimulai | P0 |
| G-06 | `apiOk` belum mendukung meta pagination | Kontrak list tidak sesuai API.md | P1 |
| G-07 | Belum ada error domain umum (selain `AuthError`) | Pemetaan error bisnis tidak konsisten | P1 |
| G-08 | Belum ada helper audit diff | Riwayat perubahan tidak informatif | P2 |
| G-09 | Belum ada test dan test dependency | Regresi authorization tidak terdeteksi | P1 |
| G-10 | Dokumentasi tidak sinkron (Drizzle, path komponen, endpoint) | Rencana dan implementasi bisa berbeda | P1 |
| G-11 | `proxy.ts` belum mencakup `/klien` dan `/perusahaan` | Bergantung pada guard halaman; harus tetap ada | P1 |
| G-12 | Belum ada request ID propagation | Penelusuran log API terbatas | P3 |

---

## 3. Authentication & Authorization Assessment

### 3.1 Yang sudah siap

- Login, logout, refresh rotation, lockout, password reset.
- Session revocation seluruh perangkat.
- Permission berbasis kode dan dibaca ulang setiap request.
- `requirePermission` untuk halaman.
- Audit log untuk aksi auth dan role.

### 3.2 Yang belum siap untuk Client Management

1. **API guard.** Route Handler belum punya helper `getApiUser`/`withPermission`. Setiap handler baru berisiko mengulang logika auth secara tidak konsisten.
2. **Client scope.** `AuthUser` tidak membawa daftar `client_id`. Belum ada query scope dan belum ada helper `requireClientAccess`.
3. **Assignment permission.** Belum ada kode izin untuk menugaskan/mencabut konsultan.
4. **Scope-all.** PRD `BR-013` menyatakan user hanya boleh mengakses klien sesuai kewenangan, tetapi tidak mendefinisikan siapa yang boleh melihat semua klien. Perlu keputusan produk.
5. **Company-level scope.** `access_scope` baru berupa konsep (PRD), belum ada bentuk data dan aturan validasinya.
6. **Portal isolation.** `requireClientUser` ada, tetapi Route Handler client harus menolak `userType = client`.

### 3.3 Rekomendasi arsitektur otorisasi

```text
Route Handler / Server Action
  → requireApiUser()            # sesi valid, userType = internal
  → requirePermission(kode)     # izin aksi
  → requireClientAccess(clientId, companyIds?)  # scope
  → service (query dengan organization_id + scope)
```

Aturan:

- **Semua** query client/company/assignment wajib memakai helper scope; tidak boleh ada query `WHERE id = $1` tanpa filter organisasi dan scope.
- `organization_id` selalu diambil dari sesi, bukan dari body.
- Endpoint tulis menolak `userType = client`.
- Penolakan scope mengembalikan `403 FORBIDDEN` tanpa data; ID yang tidak ada mengembalikan `404 NOT_FOUND`.
- Frontend hanya menyembunyikan tombol sebagai UX; server tetap menolak.

### 3.4 Permission yang diusulkan

| Kode | Kegunaan | Role awal (usulan) |
| --- | --- | --- |
| `client.read` | Melihat klien yang di-assign | Semua role internal yang relevan |
| `client.write` | Buat/ubah/arsip klien dan perusahaan | Super Admin, Tax Manager, Tax Consultant (assigned) |
| `client.assign` | Menugaskan/mencabut konsultan | Super Admin, Director, Tax Manager |
| `client.scope.all` | Melihat seluruh klien organisasi | Super Admin, Director, Tax Manager, Auditor |

Kode di atas adalah **usulan** dan wajib dikonfirmasi (lihat Open Decision OD-01 dan OD-02). Jika ditolak, alternatifnya adalah memetakan scope berdasarkan kode role, tetapi itu lebih rapuh dan tidak disarankan.

---

## 4. Functional Scope

### 4.1 Ruang lingkup MVP

| Fitur FR-01 | MVP | Catatan |
| --- | --- | --- |
| Create client | Ya | Individu dan badan usaha |
| List client | Ya | Search, filter, pagination, scope |
| Detail client | Ya | Tab Overview, Perusahaan, Penugasan |
| Update client | Ya | PATCH partial |
| Archive client | Ya | Soft archive + alasan di audit |
| Search client | Ya | `q` pada nama/kode/NPWP |
| Filter client | Ya | `status`, `client_type`, `assigned_consultant_id` |
| Pagination | Ya | Standar API.md |
| Riwayat perubahan | Ya (tulis audit) | UI Activity ditunda |
| Assigned consultant | Ya | Melalui `client_assignments` |
| Company CRUD + archive | Ya | Tanpa branch |
| Assignment CRUD | Ya | Tanpa scope perusahaan detail (lihat OD-04) |
| Detail: Engagements/Documents/Activity | Tidak | Ditunda ke modul terkait |

### 4.2 Di luar ruang lingkup

- Branch management.
- Import klien massal.
- Portal klien (lihat `ClientPortal.md`).
- Restore klien yang diarsipkan.
- Perpindahan client antar organisasi.
- Auto-generate kode klien/perusahaan (keputusan OD-09).

### 4.3 Matriks otorisasi MVP

| Aksi | Permission | Scope |
| --- | --- | --- |
| Lihat daftar/detail klien | `client.read` | Assigned atau seluruh organisasi bila `client.scope.all` |
| Buat klien | `client.write` | Organisasi sendiri |
| Ubah klien | `client.write` | Assigned atau seluruh organisasi bila scope-all |
| Arsipkan klien | `client.write` | Sama seperti ubah |
| Lihat perusahaan | `client.read` | Mengikuti scope klien induk |
| Buat/ubah/arsip perusahaan | `client.write` | Mengikuti scope klien induk |
| Lihat assignment | `client.read` | Mengikuti scope klien induk |
| Tambah/hapus assignment | `client.assign` | Assigned atau scope-all (OD-02) |

Catatan: `client_users` adalah akun portal dan **tidak** dipakai untuk penugasan staf. Penugasan staf memakai `client_assignments`.

---

## 5. Database Design Plan

### 5.1 Prinsip

1. Tidak menambah tabel yang belum dipakai. `branches` ditunda sampai ada fitur cabang.
2. `clients` sudah ada dan dipakai; perubahan skema diminimalkan.
3. Semua entitas turunan mengambil isolasi organisasi melalui `clients.organization_id`.
4. Arsip memakai `status = 'archived'`, bukan hapus permanen.
5. Riwayat perubahan memakai `audit_logs`, bukan tabel history baru.
6. Nominal tidak relevan di modul ini; NPWP/NIK disimpan sebagai `text` ternormalisasi digit.

### 5.2 `clients` (sudah ada)

Tidak perlu kolom baru untuk MVP. Yang direncanakan hanya index pendukung pencarian/filter:

| Perubahan | Alasan |
| --- | --- |
| Index `clients (organization_id, status, created_at DESC)` | Pagination dan filter status |
| Index `lower(name)` atau `pg_trgm` (opsional) | Pencarian nama; putuskan setelah uji volume |
| Index `clients (organization_id, client_type)` | Filter jenis klien |

Catatan: kolom `assigned_consultant_id` dipertahankan sementara untuk kompatibilitas, tetapi sumber kebenaran penugasan adalah `client_assignments` (OD-03).

### 5.3 `companies` (baru)

Tujuan: entitas wajib pajak di bawah klien. Satu klien banyak perusahaan (`BR-002`), dan setiap perusahaan memiliki konfigurasi akuntansi/pajak sendiri (`BR-003`).

| Kolom | Tipe | Null | Default | Keterangan |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | Tidak | `gen_random_uuid()` | PK |
| `client_id` | `uuid` | Tidak | — | FK `clients(id)` `ON DELETE RESTRICT` |
| `company_code` | `text` | Tidak | — | Unik per klien |
| `legal_name` | `text` | Tidak | — | Nama badan usaha |
| `npwp` | `text` | Ya | — | 15/16 digit, lihat OD-07 |
| `pkp_status` | `text` | Tidak | `'non_pkp'` | `pkp` / `non_pkp` (OD-11) |
| `address` | `text` | Ya | — |  |
| `contact_person` | `text` | Ya | — |  |
| `phone` | `text` | Ya | — |  |
| `email` | `text` | Ya | — |  |
| `tax_office` | `text` | Ya | — | KPP |
| `business_type` | `text` | Ya | — | Bidang usaha |
| `status` | `text` | Tidak | `'active'` | `active` / `archived` |
| `created_at` | `timestamptz` | Tidak | `now()` |  |
| `updated_at` | `timestamptz` | Tidak | `now()` | Trigger `set_updated_at()` |

Constraint dan index:

- `PRIMARY KEY (id)`.
- `UNIQUE (client_id, company_code)` — sesuai PRD.
- `CHECK pkp_status IN ('pkp','non_pkp')`.
- `CHECK status IN ('active','archived')`.
- Index `companies (client_id, status)`, `companies (npwp)`.
- Trigger `updated_at` memakai fungsi yang sudah ada.

### 5.4 `client_assignments` (baru)

Tujuan: menentukan staf internal yang boleh mengakses klien (`BR-013`) dan scope datanya.

| Kolom | Tipe | Null | Default | Keterangan |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | Tidak | `gen_random_uuid()` | PK |
| `client_id` | `uuid` | Tidak | — | FK `clients(id)` `ON DELETE CASCADE` |
| `user_id` | `uuid` | Tidak | — | FK `users(id)` `ON DELETE CASCADE` |
| `access_scope` | `jsonb` | Ya | `NULL` | `NULL` = seluruh klien. Bentuk lain: `{ "type": "companies", "company_ids": [...] }` (OD-04) |
| `created_at` | `timestamptz` | Tidak | `now()` |  |
| `updated_at` | `timestamptz` | Tidak | `now()` |  |

Constraint dan index:

- `UNIQUE (client_id, user_id)`.
- Index `client_assignments (user_id)` dan `(client_id)`.
- Validasi bahwa `user_id` adalah user internal aktif dalam organisasi yang sama dilakukan di service (bukan FK komposit).
- Company IDs di `access_scope` wajib milik klien yang sama; divalidasi di service.

Catatan: tabel `client_users` tetap khusus portal dan tidak digabung.

### 5.5 `branches` (ditunda)

Tidak dibuat pada MVP karena belum ada fitur cabang di ruang lingkup. Struktur yang direncanakan jika dibutuhkan: `id`, `company_id`, `branch_code`, `name`, `address`, `npwp`, `status`, `timestamps`, `UNIQUE(company_id, branch_code)`. Keputusan penundaan ada di OD-05.

### 5.6 `audit_logs` (integrasi, tanpa perubahan skema)

Aksi yang dicatat:

- `client_created`, `client_updated`, `client_archived`
- `company_created`, `company_updated`, `company_archived`
- `client_assignment_added`, `client_assignment_removed`

Aturan:

- `entity_type` = `client` / `company` / `client_assignment`.
- `entity_id` = UUID entitas (kolom `text`, konversi eksplisit).
- `changes` berisi `before` dan `after` untuk field yang berubah, **tanpa NPWP/NIK lengkap** (mask, lihat OD-07).
- Untuk event company/assignment, sertakan `client_id` di `changes` agar Activity klien dapat menelusuri tanpa join khusus.
- Audit ditulis dalam transaksi yang sama dengan perubahan data.

### 5.7 Strategi arsip

- Klien: `status = 'archived'`; alasan disimpan di `audit_logs.changes.reason`.
- Perusahaan: `status = 'archived'`, mengikuti pola yang sama.
- Assignment: dihapus permanen (relasi, bukan data bisnis); audit mencatat penghapusan.
- Daftar default hanya `active`; filter `status=archived` untuk melihat arsip.
- Perilaku arsip klien terhadap perusahaan/assignment belum final (OD-06).

### 5.8 Rencana migration

| Migration | Isi |
| --- | --- |
| `0009_companies.sql` | Tabel `companies`, constraint, index, trigger |
| `0010_client_assignments.sql` | Tabel `client_assignments`, constraint, index, trigger |
| `0011_client_indexes.sql` | Index tambahan pada `clients` |

Tidak ada migration pada tahap perencanaan ini.

---

## 6. API Design Plan

### 6.1 Konvensi

- Prefix `/api/v1`.
- Cookie session internal; tolak `userType = client`.
- Format respons mengikuti `docs/API.md`.
- List memakai `page`, `page_size` (maks 100), `sort`, `order`, `q`, dan filter khusus.
- `sort` memakai whitelist kolom; nilai lain → `400 VALIDATION_ERROR`.
- `PATCH` untuk update parsial.
- `DELETE` assignment mengembalikan `204`.
- Tidak memakai `Idempotency-Key` karena operasi ini tidak termasuk daftar wajib di API.md; duplikasi ditangani unique constraint → `409 CONFLICT`.
- Setiap handler: auth → permission → scope → validasi Zod → service → format respons.

### 6.2 Daftar endpoint

| # | Method | Endpoint | Fungsi | Permission | Scope |
| --- | --- | --- | --- | --- | --- |
| 1 | GET | `/api/v1/clients` | Daftar klien | `client.read` | Assigned / all |
| 2 | POST | `/api/v1/clients` | Buat klien | `client.write` | Organisasi |
| 3 | GET | `/api/v1/clients/{id}` | Detail klien | `client.read` | Assigned / all |
| 4 | PATCH | `/api/v1/clients/{id}` | Ubah klien | `client.write` | Assigned / all |
| 5 | POST | `/api/v1/clients/{id}/archive` | Arsipkan klien | `client.write` | Assigned / all |
| 6 | GET | `/api/v1/clients/{id}/companies` | Daftar perusahaan klien | `client.read` | Mengikuti klien |
| 7 | POST | `/api/v1/clients/{id}/companies` | Buat perusahaan | `client.write` | Mengikuti klien |
| 8 | GET | `/api/v1/companies/{id}` | Detail perusahaan | `client.read` | Mengikuti klien |
| 9 | PATCH | `/api/v1/companies/{id}` | Ubah perusahaan | `client.write` | Mengikuti klien |
| 10 | POST | `/api/v1/companies/{id}/archive` | Arsipkan perusahaan | `client.write` | Mengikuti klien |
| 11 | GET | `/api/v1/clients/{id}/assignments` | Daftar penugasan | `client.read` | Mengikuti klien |
| 12 | POST | `/api/v1/clients/{id}/assignments` | Tugaskan konsultan | `client.assign` | Assigned / all |
| 13 | DELETE | `/api/v1/clients/{id}/assignments/{assignmentId}` | Cabut penugasan | `client.assign` | Assigned / all |

Endpoint `GET /api/v1/companies` (global) ada di API.md, tetapi tidak diperlukan MVP karena daftar perusahaan selalu dari konteks klien. Statusnya Open Decision OD-08.

Endpoint branch tidak termasuk MVP.

### 6.3 Payload dan respons

#### 6.3.1 `GET /clients`

Query: `page`, `page_size`, `q`, `status`, `client_type`, `assigned_consultant_id`, `sort`, `order`.

Respons `200`:

```json
{
  "data": [
    {
      "id": "uuid",
      "client_code": "CL-001",
      "client_type": "corporate",
      "name": "PT Contoh",
      "npwp": "0123456789010000",
      "status": "active",
      "assigned_consultant": { "id": "uuid", "name": "Budi" },
      "created_at": "2026-11-29T07:30:00Z",
      "updated_at": "2026-11-29T07:30:00Z"
    }
  ],
  "meta": {
    "page": 1,
    "page_size": 20,
    "total": 1,
    "request_id": "uuid"
  }
}
```

Validasi: `page >= 1`, `page_size 1..100`, `status`/`client_type` enum, `q` maks 100 karakter.

#### 6.3.2 `POST /clients`

```json
{
  "client_code": "CL-001",
  "client_type": "corporate",
  "name": "PT Contoh",
  "npwp": "01.234.567.8-901.000",
  "nik": null,
  "address": "Jl. Contoh 1",
  "contact_person": "Budi",
  "phone": "08123456789",
  "email": "budi@contoh.com"
}
```

Respons `201` berisi objek klien. `status` selalu `active` saat dibuat.

Validasi: `client_code` wajib dan pola aman; `client_type` enum; `name` wajib 2–200 karakter; `npwp`/`nik` dinormalisasi; `email` format email; aturan wajib per jenis klien mengikuti OD-10.

#### 6.3.3 `GET /clients/{id}`

Respons `200` berisi objek klien + `assigned_consultants` ringkas. `403` bila di luar scope, `404` bila tidak ada.

#### 6.3.4 `PATCH /clients/{id}`

Body berisi subset field yang boleh diubah. `client_code` dan `client_type` tidak diubah (OD-09). Respons `200` objek terbaru.

#### 6.3.5 `POST /clients/{id}/archive`

```json
{ "reason": "Klien mengakhiri kerja sama" }
```

Respons `200`:

```json
{ "data": { "id": "uuid", "status": "archived" }, "meta": { "request_id": "uuid" } }
```

Aturan: `reason` wajib 10–500 karakter (usulan). Klien yang sudah `archived` → `409 CONFLICT`.

#### 6.3.6 `GET /clients/{id}/companies`

Query: `page`, `page_size`, `q`, `status`. Respons list dengan meta pagination.

#### 6.3.7 `POST /clients/{id}/companies`

```json
{
  "company_code": "PT-CONTOH-01",
  "legal_name": "PT Contoh",
  "npwp": "01.234.567.8-901.000",
  "pkp_status": "pkp",
  "address": "Jl. Contoh 1",
  "contact_person": "Budi",
  "phone": "08123456789",
  "email": "budi@contoh.com",
  "tax_office": "KPP Jakarta",
  "business_type": "Perdagangan"
}
```

Respons `201`. Duplikat `company_code` dalam klien → `409 CONFLICT`.

#### 6.3.8 `GET/PATCH /companies/{id}` dan archive

Sama seperti klien. Detail menyertakan `client_id` dan ringkasan klien. PATCH tidak mengubah `client_id`/`company_code` (OD-09). Archive memakai body `{ "reason": "..." }`.

#### 6.3.9 `GET /clients/{id}/assignments`

Respons `200`:

```json
{
  "data": [
    {
      "id": "uuid",
      "user": { "id": "uuid", "name": "Budi", "email": "budi@nalbook.local" },
      "access_scope": null,
      "created_at": "2026-11-29T07:30:00Z"
    }
  ],
  "meta": { "page": 1, "page_size": 20, "total": 1, "request_id": "uuid" }
}
```

#### 6.3.10 `POST /clients/{id}/assignments`

```json
{ "user_id": "uuid", "access_scope": null }
```

Validasi: user ada, aktif, `user_type = internal`, satu organisasi; belum ditugaskan; `access_scope` sesuai skema yang disepakati. Respons `201`.

#### 6.3.11 `DELETE /clients/{id}/assignments/{assignmentId}`

Respons `204`. `404` jika assignment tidak ada atau bukan milik klien tersebut.

### 6.4 Matriks error

| Kondisi | HTTP | Code |
| --- | --- | --- |
| Body/query tidak valid | 400 | `VALIDATION_ERROR` |
| Belum login / sesi berakhir | 401 | `UNAUTHENTICATED` |
| Tidak punya permission | 403 | `FORBIDDEN` |
| Di luar client scope | 403 | `FORBIDDEN` |
| Klien/perusahaan/assignment tidak ada | 404 | `NOT_FOUND` |
| `client_code`/`company_code` duplikat | 409 | `CONFLICT` |
| Arsip data yang sudah diarsipkan | 409 | `CONFLICT` |
| Melanggar aturan bisnis lain | 422 | `BUSINESS_RULE_VIOLATION` |
| Kesalahan tak terduga | 500 | `INTERNAL_ERROR` |

Pesan error berbahasa Indonesia, tanpa stack trace/query. Contoh: “Anda tidak memiliki akses ke klien ini.”

### 6.5 Perubahan pada helper respons

- Tambah `apiList(data, metaPagination)` atau perluas `apiOk` agar menerima meta tambahan.
- Teruskan `request_id` dari `X-Request-Id` bila ada; jika tidak, buat baru.
- Tambah `AppError` domain (`code`, `message`, `status`, `details?`) dan pemetaan terpusat; `AuthError` tetap dipakai untuk auth.

---

## 7. Frontend Design Plan

### 7.1 Rute

| Rute | Halaman |
| --- | --- |
| `/klien` | Daftar klien |
| `/klien/baru` | Form tambah klien |
| `/klien/[id]` | Detail klien (tab Overview/Perusahaan/Penugasan) |
| `/klien/[id]/ubah` | Form ubah klien |
| `/klien/[id]/perusahaan/baru` | Form tambah perusahaan |
| `/perusahaan/[id]/ubah` | Form ubah perusahaan |

Tab memakai query `?tab=ringkasan|perusahaan|penugasan` agar tidak menambah rute berlebihan. Tab Engagements, Documents, dan Activity ditampilkan sebagai bagian “Menyusul” atau tidak ditampilkan pada MVP.

### 7.2 Spesifikasi halaman

**Client List**

- Header: judul “Klien”, deskripsi singkat, tombol **Tambah klien**.
- Toolbar: pencarian (`q`), filter status, filter jenis klien; submit sebagai form GET.
- Tabel: Kode, Nama, Jenis, NPWP/NIK (mask), Konsultan, Status, Aksi.
- Pagination server-side dengan tautan halaman.
- Empty: “Belum ada klien. Tambahkan klien pertama.” + tombol tambah.
- Filter kosong: “Tidak ada klien yang cocok dengan pencarian.”
- Error: pesan + tombol coba lagi.
- Loading: `loading.tsx` dengan skeleton baris tabel.

**Create/Edit Client**

- Field: kode klien, jenis klien (radio/select), nama, NPWP/NIK kondisional, alamat, contact person, telepon, email.
- Jenis klien mengubah field identitas pajak yang ditampilkan.
- Server Action + `useActionState`; error sebagai toast; sukses redirect ke detail dengan toast.
- `noValidate` di form; validasi server tetap utama.
- Tombol: **Simpan klien**, **Batal**.

**Client Detail**

- Header: nama, kode, badge status, tombol Ubah dan Arsipkan.
- Tab ringkasan: identitas, kontak, konsultan utama, metadata.
- Tab perusahaan: tabel perusahaan + tombol tambah; aksi ubah/arsip.
- Tab penugasan: daftar konsultan + form tambah + tombol cabut dengan konfirmasi.
- Arsip: dialog konfirmasi dengan alasan wajib.

**Company Form**

- Field: kode perusahaan, legal name, NPWP, status PKP, alamat, kontak, KPP, bidang usaha.
- Pola form sama dengan klien.

**Assignment Management**

- Pilih user internal aktif; tampilkan role/nama/email.
- Scope default “Seluruh klien”; opsi per perusahaan bila OD-04 disetujui.
- Cegah duplikat di UI, tetap divalidasi di server.

### 7.3 Komponen

Reuse: `AppShell`, `Card`, `Button`, `Input`, `Alert`/`useToast`, `SessionRefresher`, `ToastOnMount`.

Komponen baru yang diusulkan (minimal, tanpa library):

| Komponen | Alasan |
| --- | --- |
| `Select` | Filter dan form; `Input` hanya untuk teks |
| `Textarea` | Alamat dan alasan arsip |
| `Badge` | Status aktif/arsip, jenis klien |
| `Table` (pembungkus gaya) | Konsistensi tabel dan scroll horizontal |
| `Pagination` | Navigasi halaman server-side |
| `Tabs` (tautan) | Tab detail klien |
| `EmptyState` | Memenuhi DESIGN.md |
| `ConfirmDialog` | Arsip dan cabut assignment |

Jika komponen di atas tidak diperlukan, gunakan elemen semantik dengan kelas Tailwind yang sama; jangan menduplikasi gaya di banyak halaman.

### 7.4 State dan konsistensi

- Loading: `app/(internal)/klien/loading.tsx`.
- Error: `app/(internal)/klien/error.tsx` (client component) dengan tombol coba lagi.
- Empty dan filter kosong dibedakan.
- Toast kanan bawah untuk semua hasil aksi, sesuai DESIGN.md.
- Tanpa gradient; latar putih/zinc, aksen biru; tabel mudah dibaca.
- Semua teks UI Bahasa Indonesia.
- Form mudah dipakai: label jelas, hint, error actionable, urutan field logis.

### 7.5 Navigasi

- Aktifkan menu **Klien** yang sudah ada di sidebar.
- Tambahkan menu **Perusahaan** hanya jika ada halaman daftar global; jika tidak, biarkan perusahaan diakses dari detail klien (OD-08).
- Perbarui `proxy.ts` matcher ke `/klien/:path*` dan `/perusahaan/:path*` (guard sebenarnya tetap di server).

---

## 8. Security Considerations

| Risiko | Kontrol wajib |
| --- | --- |
| IDOR / akses klien lain | `requireClientAccess` pada setiap baca/tulis; scope diterapkan di SQL, bukan setelah fetch |
| Kebocoran lintas organisasi | `organization_id` dari sesi; semua query memfilter organisasi |
| Akses perusahaan di luar klien | Perusahaan diambil lewat join ke `clients` + scope; `client_id` tidak dipercaya dari body |
| Assignment lintas organisasi | Validasi user internal + organisasi sama di service |
| Eskalasi via UI | Semua izin diperiksa ulang di Route Handler/Server Action |
| CSRF pada API cookie | SameSite=Lax; tambahkan pemeriksaan `Origin`/`Referer` untuk POST/PATCH/DELETE |
| NPWP/NIK sensitif | Mask pada list, audit, dan log; nilai penuh hanya di detail berizin |
| Update/arsip tanpa izin | `client.write` + scope; arsip butuh alasan |
| Error membocorkan data | 403 tanpa payload; 500 generik; tanpa stack/query |
| Brute force/enumerasi | Rate limit endpoint baca/tulis (API.md) — minimal untuk MVP atau catat sebagai risiko |
| Portal | Tolak `userType = client` pada seluruh endpoint internal |
| Audit | Tulis before/after dalam transaksi; jangan simpan NPWP/NIK lengkap |

Prinsip: **jangan hanya menyembunyikan tombol di frontend**. Setiap aksi diverifikasi di server.

---

## 9. Implementation Phases

| Phase | Fokus | Kompleksitas | Estimasi* |
| --- | --- | --- | --- |
| 0 | Keputusan & penyelarasan dokumen | Rendah | 0.5–1 hari |
| 1 | Foundation authorization | Sedang | 2–3 hari |
| 2 | Database | Sedang | 2–3 hari |
| 3 | Backend service + API | Tinggi | 5–7 hari |
| 4 | Frontend | Tinggi | 5–8 hari |
| 5 | Testing & QA | Sedang–Tinggi | 3–5 hari |

\* Asumsi satu developer, belum termasuk review produk dan UAT.

Urutan dependency:

```text
Phase 0 (keputusan)
  → Phase 1 (permission, scope, API guard)
    → Phase 2 (migration companies & assignments)
      → Phase 3 (service, API)
        → Phase 4 (UI)
          → Phase 5 (test, docs, review)
```

Phase 1 dan 2 dapat berjalan sebagian paralel setelah keputusan OD-01/OD-02/OD-04. Frontend tidak boleh dimulai sebelum service dan API contract stabil.

---

## 10. Task Breakdown

### Phase 0 — Keputusan dan penyelarasan

| ID | Task | Depends | Priority | Expected Output | Acceptance Criteria |
| --- | --- | --- | --- | --- | --- |
| CM-001 | Selesaikan Open Decision OD-01 s.d. OD-11 | — | P0 | Keputusan tertulis di dokumen fitur | Semua keputusan yang memblokir desain sudah disetujui |
| CM-002 | Selaraskan TRD/ERD/API/DESIGN dengan kondisi repository | CM-001 | P1 | Dokumen diperbarui | Tidak ada rujukan Drizzle/path komponen yang salah |
| CM-003 | Perbarui `docs/feat/ClientManagement.md` sesuai lingkup MVP | CM-001 | P1 | Dokumen fitur akurat | Fitur, endpoint, dan status sesuai rencana |

### Phase 1 — Foundation authorization

| ID | Task | Depends | Priority | Expected Output | Acceptance Criteria |
| --- | --- | --- | --- | --- | --- |
| CM-010 | Tambah kode permission `client.assign` dan `client.scope.all` ke katalog | CM-001 | P0 | `lib/auth/permissions.ts` diperbarui | Kode tampil di halaman peran; validasi menolak kode tak dikenal |
| CM-011 | Backfill permission baru ke role yang disetujui | CM-010 | P0 | Migration/seed role | Role yang ditentukan memiliki izin baru; tidak ada role lain berubah |
| CM-012 | Buat helper autentikasi Route Handler internal | CM-001 | P0 | `requireApiUser`, `requireApiPermission` | Request tanpa sesi → 401; user portal → 403 |
| CM-013 | Buat `AppError` dan pemetaan error API | CM-012 | P1 | Error domain + mapping | Error bisnis menghasilkan code/status yang benar |
| CM-014 | Buat helper client scope (`getScope`, `assertClientAccess`) | CM-010, CM-011 | P0 | `lib/clients/scope.ts` | User assigned hanya bisa akses kliennya; scope-all bisa semua |
| CM-015 | Perluas `apiOk`/tambah `apiList` untuk pagination dan request ID | CM-012 | P1 | Helper respons | List mengembalikan meta page/page_size/total |
| CM-016 | Buat helper audit diff + masking NPWP/NIK | CM-013 | P1 | Helper audit | Perubahan tercatat before/after tanpa data sensitif penuh |
| CM-017 | Perbarui `proxy.ts` matcher untuk area klien | CM-012 | P2 | Matcher diperluas | Cookie tidak ada → redirect; guard server tetap berlaku |

### Phase 2 — Database

| ID | Task | Depends | Priority | Expected Output | Acceptance Criteria |
| --- | --- | --- | --- | --- | --- |
| CM-020 | Migration `companies` | CM-001 | P0 | `0009_companies.sql` | Fresh DB + existing DB dapat migrasi; constraint aktif |
| CM-021 | Migration `client_assignments` | CM-001, CM-014 | P0 | `0010_client_assignments.sql` | Unique client+user; index tersedia |
| CM-022 | Migration index tambahan `clients` | CM-020 | P1 | `0011_client_indexes.sql` | Query list memakai index yang sesuai |
| CM-023 | Verifikasi constraint dan trigger | CM-020, CM-021 | P1 | Hasil uji manual/SQL | Duplikat kode ditolak; updated_at berubah |
| CM-024 | Putuskan dan dokumentasikan penundaan `branches` | CM-001 | P3 | Keputusan OD-05 | Tidak ada tabel branch yang tidak dipakai |

### Phase 3 — Backend

| ID | Task | Depends | Priority | Expected Output | Acceptance Criteria |
| --- | --- | --- | --- | --- | --- |
| CM-030 | Skema validasi client (Zod) | CM-001 | P0 | `lib/validators/client.ts` | Field, enum, NPWP/NIK, conditional rule teruji |
| CM-031 | Service client: list, detail, create, update, archive | CM-030, CM-014 | P0 | `lib/clients/clients.ts` | Semua query memakai organisasi + scope; audit ditulis |
| CM-032 | Route Handler client (5 endpoint) | CM-031, CM-012 | P0 | `app/api/v1/clients/**` | Sesuai kontrak; error matrix benar |
| CM-033 | Skema validasi company | CM-001 | P0 | `lib/validators/company.ts` | Field dan enum tervalidasi |
| CM-034 | Service company + archive | CM-033, CM-031 | P0 | `lib/clients/companies.ts` | Scope mengikuti klien induk; duplikat → conflict |
| CM-035 | Route Handler company (5 endpoint) | CM-034, CM-012 | P0 | `app/api/v1/companies/**` dan nested | Sesuai kontrak |
| CM-036 | Skema validasi assignment | CM-001, CM-004 | P0 | `lib/validators/assignment.ts` | `access_scope` tervalidasi |
| CM-037 | Service assignment: list, add, remove | CM-036, CM-031 | P0 | `lib/clients/assignments.ts` | User valid; duplikat ditolak; audit ditulis |
| CM-038 | Route Handler assignment (3 endpoint) | CM-037, CM-012 | P0 | `app/api/v1/clients/[id]/assignments/**` | DELETE 204; akses lintas klien 403/404 |
| CM-039 | Query activity dari audit_logs | CM-031 | P2 | Query activity | Dapat membaca event klien; siap untuk UI fase berikut |
| CM-040 | Rate limit endpoint client (opsional MVP) | CM-032 | P3 | Middleware/helper | Sesuai API.md atau dicatat sebagai risiko |

### Phase 4 — Frontend

| ID | Task | Depends | Priority | Expected Output | Acceptance Criteria |
| --- | --- | --- | --- | --- | --- |
| CM-050 | Komponen UI dasar (select, textarea, badge, table, pagination, tabs, empty state, dialog) | CM-002 | P1 | Komponen di `components/ui` | Dipakai ulang; tanpa duplikasi gaya |
| CM-051 | Halaman daftar klien + search/filter/pagination | CM-031, CM-050 | P0 | `/klien` | Data sesuai scope; state loading/empty/error |
| CM-052 | Form tambah/ubah klien + Server Action | CM-030, CM-031, CM-050 | P0 | `/klien/baru`, `/klien/[id]/ubah` | Validasi server; toast; redirect benar |
| CM-053 | Halaman detail klien + tab ringkasan | CM-031, CM-050 | P0 | `/klien/[id]` | Menampilkan data; tombol sesuai izin |
| CM-054 | Tab perusahaan + form tambah/ubah/arsip | CM-033, CM-034, CM-053 | P0 | Tab perusahaan | List, create, update, archive berfungsi |
| CM-055 | Tab penugasan + tambah/cabut | CM-036, CM-037, CM-053 | P0 | Tab penugasan | Duplikat dicegah; konfirmasi cabut |
| CM-056 | Aksi arsip klien dengan alasan | CM-031, CM-053 | P0 | Dialog arsip | Alasan wajib; status berubah; audit tercatat |
| CM-057 | Loading/error/empty state area klien | CM-051 | P1 | `loading.tsx`, `error.tsx`, empty states | Sesuai DESIGN.md |
| CM-058 | Aktivasi navigasi dan responsivitas | CM-051, CM-054 | P1 | Sidebar/proxy/halaman responsif | Menu aktif; tabel nyaman di layar kecil |
| CM-059 | Tab Engagements/Documents/Activity (placeholder terkontrol) | CM-053 | P3 | Tab bertanda “Menyusul” | Tidak menampilkan data palsu |

### Phase 5 — Quality Assurance

| ID | Task | Depends | Priority | Expected Output | Acceptance Criteria |
| --- | --- | --- | --- | --- | --- |
| CM-060 | Siapkan Vitest + database uji | CM-020, CM-021 | P1 | Konfigurasi test | Test dapat membuat/migrasi DB uji |
| CM-061 | Unit test validator dan formatter NPWP/NIK | CM-030, CM-033 | P1 | Test unit | Kasus valid/invalid tercakup |
| CM-062 | Integration test service client/company/assignment | CM-031, CM-034, CM-037 | P0 | Test service | CRUD, archive, duplikat, audit |
| CM-063 | Contract test Route Handler | CM-032, CM-035, CM-038 | P1 | Test kontrak | Status, body, dan error sesuai API.md |
| CM-064 | Authorization/IDOR test | CM-014, CM-032, CM-038 | P0 | Test keamanan | User assigned tidak bisa akses klien lain; portal ditolak |
| CM-065 | E2E alur klien → perusahaan → assignment | CM-052, CM-054, CM-055 | P2 | Playwright test | Alur utama lulus di browser |
| CM-066 | Update dokumentasi dan status fitur | Semua | P1 | Docs + `_INDEX` | Status `review`; dokumen sesuai implementasi |
| CM-067 | Jalankan `npm run lint` dan `npm run build` | Semua | P0 | Bukti lolos | Tidak ada error/warning baru |

---

## 11. Acceptance Criteria

### 11.1 Per phase

- **Phase 0:** seluruh keputusan yang memblokir sudah tertulis; dokumen tidak saling bertentangan.
- **Phase 1:** API tanpa sesi 401; tanpa izin 403; user assigned tidak dapat mengakses klien lain; list mengembalikan meta pagination.
- **Phase 2:** migration berjalan di DB kosong dan DB existing; constraint duplikat, enum, dan foreign key terbukti.
- **Phase 3:** 13 endpoint berfungsi sesuai kontrak; setiap tulis mencatat audit; tidak ada query tanpa filter organisasi/scope.
- **Phase 4:** seluruh halaman dapat dipakai; state loading/empty/error tersedia; tombol mengikuti izin dan server tetap menolak aksi terlarang.
- **Phase 5:** test authorization dan integration lulus; lint/build lulus; dokumentasi diperbarui.

### 11.2 Per fitur FR-01

- [ ] Klien individu dan badan usaha dapat dibuat.
- [ ] Kode klien unik per organisasi.
- [ ] Daftar klien mendukung pencarian, filter, pagination, dan scope.
- [ ] Detail klien menampilkan ringkasan, perusahaan, dan penugasan.
- [ ] Klien dan perusahaan dapat diubah dan diarsipkan tanpa hapus permanen.
- [ ] Satu klien dapat memiliki banyak perusahaan dengan kode unik per klien.
- [ ] Konsultan dapat ditugaskan dan dicabut; akses mengikuti assignment.
- [ ] NPWP/NIK tervalidasi dan ditampilkan sesuai kebijakan masking.
- [ ] Setiap perubahan klien/perusahaan/assignment tercatat di audit log.
- [ ] Pengguna tanpa izin/scope ditolak di server, bukan hanya di UI.
- [ ] Lint dan build lolos.

---

## 12. Testing Strategy

### 12.1 Kondisi saat ini

Belum ada framework test maupun dependency test. TRD menetapkan Vitest + Playwright, tetapi belum diwujudkan. Penambahan dependency harus disetujui karena di luar aturan “tanpa dependency baru tanpa alasan”; alasannya adalah kebutuhan regresi authorization (TRD §13).

### 12.2 Lapisan test

| Lapisan | Alat | Cakupan |
| --- | --- | --- |
| Unit | Vitest | Zod, normalisasi NPWP/NIK, scope logic, pemetaan error |
| Integration | Vitest + `pg` + DB uji | Service CRUD, archive, audit, unique constraint, scope SQL |
| Contract | Vitest | Route Handler: status, body, error code |
| Authorization | Vitest | IDOR, lintas organisasi, portal ditolak, permission kurang |
| E2E | Playwright | Login → tambah klien → tambah perusahaan → tugaskan konsultan → arsip |

### 12.3 Data uji

- 1 organisasi.
- User: super admin, tax manager, consultant A, consultant B, auditor, portal user.
- 2 klien; consultant A hanya assigned ke klien 1.
- 2–3 perusahaan.
- Klien lain sebagai target IDOR.

### 12.4 Aturan

- Test authorization wajib ada untuk setiap endpoint baca dan tulis.
- Database uji memakai migration runner yang sama; tidak memakai data produksi.
- Setiap bug authorization yang ditemukan menambah test regresi.
- E2E tidak menggantikan integration test untuk aturan bisnis.

---

## 13. Dependencies

### 13.1 Internal

- Identity/RBAC selesai (sudah).
- Role management selesai (sudah).
- `organizations` dan user internal tersedia (sudah).
- Keputusan OD-01/OD-02/OD-04 (belum).
- Helper scope dan API guard (belum, Phase 1).
- Tabel `companies` dan `client_assignments` (belum, Phase 2).

### 13.2 Eksternal / tools

- PostgreSQL (tersedia).
- Vitest + Playwright + database uji (belum; perlu persetujuan).
- Tidak ada object storage/email yang dibutuhkan untuk MVP ini.

---

## 14. Risks

| ID | Risiko | Dampak | Mitigasi |
| --- | --- | --- | --- |
| R-01 | Scope salah diterapkan | Kebocoran data lintas klien | Satu helper scope, query berfilter, test IDOR wajib |
| R-02 | Permission assignment/scope-all diputuskan terlambat | Backend dan UI berubah besar | Selesaikan OD-01/OD-02 sebelum Phase 1 |
| R-03 | Semantik `access_scope` ambigu | Implementasi scope perusahaan tidak konsisten | Tetapkan bentuk data dan validasi di OD-04 |
| R-04 | Arsip tanpa aturan turunan | Data perusahaan/assignment menggantung | Tetapkan OD-06 sebelum implementasi arsip |
| R-05 | Test infra tidak ada | Regresi authorization tidak terdeteksi | Prioritaskan CM-060/CM-064 |
| R-06 | Dokumentasi tidak sinkron | Implementasi menyimpang dari kontrak | CM-002 dan CM-066 |
| R-07 | Validasi NPWP 15 vs 16 digit | Data invalid/ditolak keliru | OD-07 dan unit test |
| R-08 | Tidak ada API auth guard | Endpoint baru lupa cek sesi/izin | Helper wajib, code review checklist |
| R-09 | Dua jalur tulis (REST vs Server Action) | Duplikasi logika | Keduanya memanggil service yang sama |
| R-10 | Query list lambat | UX buruk saat data bertambah | Pagination, index, ukur sebelum trigram |
| R-11 | Duplikasi kode klien/perusahaan | Race condition | Unique constraint + mapping 409 |

---

## 15. Open Decisions

| ID | Pertanyaan | Dampak | Rekomendasi | Pemilik |
| --- | --- | --- | --- | --- |
| OD-01 | Siapa yang boleh melihat seluruh klien organisasi? Memakai permission `client.scope.all` atau kode role? | Menentukan helper scope dan role seed | Tambah `client.scope.all`; berikan ke Super Admin, Director, Tax Manager, Auditor | Produk |
| OD-02 | Apakah assignment memakai permission sendiri `client.assign`? | Batas kewenangan Tax Consultant | Ya; `client.assign` hanya untuk Super Admin/Director/Tax Manager | Produk |
| OD-03 | `clients.assigned_consultant_id` atau `client_assignments` sebagai sumber kebenaran? | Duplikasi data konsultan | `client_assignments` sumber kebenaran; `assigned_consultant_id` informatif/dipertahankan sementara | Teknis |
| OD-04 | Bentuk `access_scope` dan apakah scope perusahaan ditegakkan di MVP? | Kompleksitas service/UI | MVP: `NULL` = seluruh klien; scope perusahaan ditunda | Produk + Teknis |
| OD-05 | Apakah `branches` masuk MVP? | Menambah tabel dan UI | Tunda; buat saat fitur cabang dibutuhkan | Produk |
| OD-06 | Apa yang terjadi pada perusahaan/assignment saat klien diarsipkan? Boleh restore? | Integritas data | Arsip klien menyembunyikan klien dari daftar aktif; perusahaan/assignment tidak dihapus; restore ditunda | Produk |
| OD-07 | NPWP 15 atau 16 digit? Apakah NPWP/NIK dienkripsi/dimask? | Validasi dan keamanan data | Terima 15/16 digit setelah normalisasi; mask di list/audit/log; nilai penuh hanya di detail | Produk + Security |
| OD-08 | Apakah `GET /api/v1/companies` global diperlukan? | Cakupan API/UI | Tunda; daftar perusahaan selalu dari klien | Teknis |
| OD-09 | Apakah `client_code`/`company_code`/`client_type` immutable? Auto-generate? | Referensi dan UX | Immutable setelah dibuat; kode diisi manual di MVP | Produk |
| OD-10 | Apakah NPWP wajib untuk corporate dan NIK wajib untuk individual? | Validasi form/API | Wajib sesuai jenis klien | Produk |
| OD-11 | Nilai `pkp_status` | Enum database | `pkp` / `non_pkp` | Produk |
| OD-12 | Drizzle ORM atau `pg` mentah? | Arsitektur dan dokumen | Pertahankan `pg` seperti auth; perbarui TRD | Teknis |
| OD-13 | Kapan tab Activity dan riwayat perubahan ditampilkan? | Cakupan UI | Tulis audit di MVP; UI Activity fase berikutnya | Produk |
| OD-14 | UI memakai REST atau Server Action? | Duplikasi/keamanan | Server Action untuk form internal, keduanya memanggil service yang sama | Teknis |
| OD-15 | Apakah rate limit API client masuk MVP? | Keamanan/abuse | Minimal untuk endpoint tulis; jika ditunda, catat sebagai risiko | Produk + Teknis |

---

## 16. Definition of Done

- Seluruh task P0 selesai.
- 13 endpoint MVP sesuai kontrak dan diuji.
- Semua halaman MVP berfungsi dengan state loading/empty/error.
- Tidak ada query client/company/assignment tanpa filter organisasi dan scope.
- Test authorization lintas klien lulus.
- Audit log tercatat untuk setiap perubahan.
- `npm run lint` dan `npm run build` lulus.
- Dokumentasi (`docs/feat/ClientManagement.md`, `docs/ERD.md`, `docs/API.md`, `_INDEX.md`) diperbarui dan status fitur menjadi `review`.
