# ERD — Entity Relationship Diagram

Status: draft
Versi: 1.0
Terakhir diperbarui: 2026-12-05
Terkait: [PRD](./PRD.md) · [TRD](./TRD.md) · [API](./API.md)

## 1. Prinsip

1. Satu organisasi memiliki banyak klien; satu klien memiliki banyak perusahaan.
2. Semua transaksi keuangan dan pajak terikat ke `company_id`.
3. `accounting_periods` dan `tax_periods` adalah entitas berbeda dengan siklus hidup berbeda.
4. Nominal memakai `NUMERIC`, bukan floating point.
5. Hasil kalkulasi pajak menyimpan snapshot dan versi aturan.
6. Data posted/submitted bersifat immutable; koreksi memakai reversal atau versi baru.
7. Dokumen dapat terhubung ke banyak entitas melalui `document_relations`.

**Kolom umum** pada hampir semua tabel:

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| `id` | `uuid` | Primary key, default `gen_random_uuid()` |
| `created_at` | `timestamptz` | Waktu dibuat |
| `updated_at` | `timestamptz` | Waktu diubah |

## 2. Diagram domain

### 2.1 Identitas, klien, dan engagement

```mermaid
erDiagram
  ORGANIZATIONS ||--o{ USERS : memiliki
  ORGANIZATIONS ||--o{ CLIENTS : mengelola
  ORGANIZATIONS ||--o{ AUDIT_LOGS : mencatat
  ROLES ||--o{ USERS : diberikan_kepada
  USERS ||--o{ SESSIONS : membuka
  CLIENTS ||--o{ COMPANIES : memiliki
  CLIENTS ||--o{ CLIENT_USERS : memberi_akses
  USERS ||--o{ CLIENT_USERS : portal
  CLIENTS ||--o{ CLIENT_ASSIGNMENTS : ditugaskan
  USERS ||--o{ CLIENT_ASSIGNMENTS : menangani
  COMPANIES ||--o{ BRANCHES : memiliki
  COMPANIES ||--o{ ENGAGEMENTS : memiliki
  ENGAGEMENTS ||--o{ ENGAGEMENT_ASSIGNMENTS : menugaskan
  USERS ||--o{ ENGAGEMENT_ASSIGNMENTS : bekerja
  COMPANIES ||--o{ TASKS : memiliki
  USERS ||--o{ TASKS : mengerjakan
```

### 2.2 Akuntansi

```mermaid
erDiagram
  COMPANIES ||--o{ ACCOUNTS : memiliki
  COMPANIES ||--o{ ACCOUNTING_PERIODS : membuka
  COMPANIES ||--o{ JOURNAL_ENTRIES : mencatat
  ACCOUNTING_PERIODS ||--o{ JOURNAL_ENTRIES : membatasi
  JOURNAL_ENTRIES ||--|{ JOURNAL_LINES : berisi
  ACCOUNTS ||--o{ JOURNAL_LINES : dipakai
  JOURNAL_ENTRIES ||--o{ JOURNAL_SOURCES : berasal_dari
  COMPANIES ||--o{ CUSTOMERS : memiliki
  COMPANIES ||--o{ SUPPLIERS : memiliki
  CUSTOMERS ||--o{ SALES_INVOICES : menerima
  SALES_INVOICES ||--|{ SALES_INVOICE_LINES : berisi
  ACCOUNTS ||--o{ SALES_INVOICE_LINES : diklasifikasi
  SUPPLIERS ||--o{ PURCHASE_INVOICES : menerbitkan
  PURCHASE_INVOICES ||--|{ PURCHASE_INVOICE_LINES : berisi
  COMPANIES ||--o{ PAYMENTS : mencatat
  COMPANIES ||--o{ IMPORT_JOBS : mengimpor
  IMPORT_JOBS ||--o{ IMPORT_ROWS : berisi
```

### 2.3 Pajak

```mermaid
erDiagram
  TAX_TYPES ||--o{ TAX_OBJECTS : mengelompokkan
  TAX_OBJECTS ||--o{ TAX_RULES : diatur
  TAX_RULES ||--o{ TAX_RULE_CONDITIONS : bersyarat
  TAX_RULES ||--o{ TAX_RULE_RATES : bertarif
  TAX_RULES ||--o{ TAX_RULE_REFERENCES : merujuk
  COMPANIES ||--o{ TAX_PROFILES : memiliki
  COMPANIES ||--o{ TAX_CONFIGURATIONS : mengonfigurasi
  COMPANIES ||--o{ TAX_PERIODS : membuka
  TAX_TYPES ||--o{ TAX_PERIODS : berlaku
  COMPANIES ||--o{ TAX_TRANSACTIONS : mencatat
  TAX_PERIODS ||--o{ TAX_TRANSACTIONS : mengelompokkan
  TAX_TRANSACTIONS ||--o{ TAX_CALCULATIONS : dihitung
  TAX_RULES ||--o{ TAX_CALCULATIONS : digunakan
  TAX_CALCULATIONS ||--|{ TAX_CALCULATION_LINES : merinci
  TAX_TRANSACTIONS ||--o{ WITHHOLDING_DOCUMENTS : menghasilkan
  COMPANIES ||--o{ TAX_INVOICES : menerbitkan
  TAX_INVOICES ||--|{ TAX_INVOICE_LINES : merinci
  TAX_PERIODS ||--o{ TAX_PAYMENTS : dibayar
  TAX_PERIODS ||--o{ TAX_ADJUSTMENTS : dikoreksi
```

### 2.4 Rekonsiliasi, pelaporan, dan pendukung

```mermaid
erDiagram
  COMPANIES ||--o{ FISCAL_RECONCILIATIONS : memiliki
  FISCAL_RECONCILIATIONS ||--o{ FISCAL_ADJUSTMENTS : berisi
  FISCAL_ADJUSTMENTS ||--o{ FISCAL_ADJUSTMENT_SOURCES : berasal_dari
  COMPANIES ||--o{ FISCAL_LOSSES : memiliki
  FISCAL_LOSSES ||--o{ FISCAL_LOSS_UTILIZATIONS : dimanfaatkan
  COMPANIES ||--o{ TAX_RETURNS : membuat
  TAX_PERIODS ||--o{ TAX_RETURNS : terkait
  TAX_RETURNS ||--o{ TAX_RETURN_DETAILS : merinci
  TAX_RETURNS ||--o{ TAX_RETURN_VERSIONS : menyimpan
  TAX_RETURNS ||--o{ TAX_SUBMISSIONS : dikirim
  TAX_SUBMISSIONS ||--o{ INTEGRATION_JOBS : diproses
  INTEGRATION_CONNECTIONS ||--o{ INTEGRATION_JOBS : menyediakan
  INTEGRATION_JOBS ||--o{ INTEGRATION_LOGS : mencatat
  COMPANIES ||--o{ TAX_DOCUMENTS : menyimpan
  TAX_DOCUMENTS ||--o{ DOCUMENT_RELATIONS : terhubung
```

## 3. Definisi tabel

### 3.1 Identitas dan akses

| Tabel | Kolom utama | Constraint |
| --- | --- | --- |
| `organizations` | `id`, `name`, `code` | `UNIQUE(code)` |
| `users` | `id`, `organization_id`, `role_id`, `name`, `email`, `password_hash`, `user_type`, `status`, `mfa_enabled`, `mfa_secret` (terenkripsi), `failed_login_attempts`, `locked_until`, `must_change_password`, `last_login_at`, `reset_otp_hash`, `reset_otp_expires_at`, `reset_otp_attempts`, `reset_otp_requested_at` | `UNIQUE(organization_id, lower(email))`; `user_type IN ('internal','client')`; `status IN ('active','inactive','locked')`; `reset_otp_attempts >= 0`; FK `role_id` |
| `roles` | `id`, `code`, `name`, `permissions` | `UNIQUE(code)`; `permissions` bertipe `jsonb` berisi array kode izin |
| `sessions` | `id`, `user_id`, `access_token_hash`, `access_expires_at`, `absolute_expires_at`, `ip`, `user_agent`, `last_seen_at`, `revoked_at`, `idempotency_key_hash`, `idempotency_payload_hash`, `mfa_verified` | Index `user_id`, `access_expires_at`, `active`; `UNIQUE(user_id, idempotency_key_hash)` parsial untuk key yang tidak null; `mfa_verified` menandai sesi yang sudah lolos verifikasi MFA |
| `refresh_tokens` | `id`, `session_id`, `token_hash`, `expires_at`, `used_at`, `replaced_by_id` | `UNIQUE(token_hash)`; index `session_id`, `expires_at` |
| `client_users` | `id`, `client_id`, `user_id`, `access_level`, `status` | `UNIQUE(client_id, user_id)`; `access_level IN ('viewer','uploader')` |

Catatan:

- `client_users` menghubungkan akun portal ke klien. Akun portal tidak memiliki role internal.
- `access_scope` menyimpan batas akses, misalnya daftar `company_id` atau `all`.
- Setiap pengguna internal memiliki tepat satu peran melalui `users.role_id`. Daftar izin disimpan di `roles.permissions` sebagai array kode izin; katalog izin berada di `lib/auth/permissions.ts`. Tabel `permissions`, `role_permissions`, dan `user_roles` tidak lagi dipakai.
- State OTP reset kata sandi disimpan di `users` (`reset_otp_hash`, `reset_otp_expires_at`, `reset_otp_attempts`, `reset_otp_requested_at`). Tidak ada tabel token reset terpisah.

### 3.2 Klien dan engagement

| Tabel | Kolom utama | Constraint |
| --- | --- | --- |
| `clients` | `id`, `organization_id`, `client_code`, `client_type`, `name`, `npwp`, `nik`, `address`, `contact_person`, `phone`, `email`, `status`, `assigned_consultant_id` | `UNIQUE(organization_id, client_code)`; `client_type IN ('individual','corporate')` |
| `companies` | `id`, `client_id`, `company_code`, `legal_name`, `npwp`, `pkp_status`, `address`, `tax_office`, `business_type`, `status` | `UNIQUE(client_id, company_code)` |
| `branches` | `id`, `company_id`, `branch_code`, `name`, `address`, `npwp` | `UNIQUE(company_id, branch_code)` |
| `engagements` | `id`, `company_id`, `service_type`, `start_date`, `end_date`, `scope`, `pic_id`, `status` | Index `company_id`, `status` |
| `engagement_assignments` | `id`, `engagement_id`, `user_id`, `assignment_role` | `UNIQUE(engagement_id, user_id)` |
| `tasks` | `id`, `company_id`, `title`, `description`, `due_date`, `priority`, `status`, `assigned_to`, `related_type`, `related_id` | Index `assigned_to`, `due_date`, `status` |

### 3.3 Akuntansi

| Tabel | Kolom utama | Constraint |
| --- | --- | --- |
| `accounts` | `id`, `company_id`, `code`, `name`, `account_type`, `normal_balance`, `parent_id`, `is_active` | `UNIQUE(company_id, code)` |
| `accounting_periods` | `id`, `company_id`, `period_start`, `period_end`, `status` | `UNIQUE(company_id, period_start)`; `status IN ('open','closed')` |
| `journal_entries` | `id`, `company_id`, `period_id`, `journal_number`, `date`, `description`, `status`, `source_type`, `posted_at`, `posted_by`, `reversal_of_id` | `UNIQUE(company_id, journal_number)` |
| `journal_lines` | `id`, `journal_entry_id`, `account_id`, `debit`, `credit`, `description` | `CHECK (debit = 0 OR credit = 0)`; `CHECK (debit >= 0 AND credit >= 0)` |
| `journal_sources` | `id`, `journal_entry_id`, `source_type`, `source_id` | Index `(source_type, source_id)` |
| `customers` | `id`, `company_id`, `name`, `npwp`, `address` | Index `company_id` |
| `suppliers` | `id`, `company_id`, `name`, `npwp`, `address` | Index `company_id` |
| `sales_invoices` | `id`, `company_id`, `customer_id`, `invoice_number`, `invoice_date`, `total`, `tax_base`, `status` | `UNIQUE(company_id, invoice_number)` |
| `sales_invoice_lines` | `id`, `invoice_id`, `account_id`, `description`, `quantity`, `unit_price`, `amount` | `amount = quantity * unit_price` divalidasi service |
| `purchase_invoices` | `id`, `company_id`, `supplier_id`, `invoice_number`, `invoice_date`, `total`, `tax_base`, `status` | `UNIQUE(company_id, invoice_number)` |
| `purchase_invoice_lines` | `id`, `invoice_id`, `account_id`, `description`, `quantity`, `unit_price`, `amount` | Index `invoice_id` |
| `payments` | `id`, `company_id`, `payment_date`, `amount`, `payment_type`, `reference`, `status` | Index `company_id`, `payment_date` |
| `import_jobs` | `id`, `company_id`, `file_name`, `storage_key`, `file_hash`, `status`, `total_rows`, `valid_rows`, `uploaded_by` | Index `company_id`, `status` |
| `import_rows` | `id`, `import_job_id`, `row_number`, `raw_data`, `status`, `error_message`, `entity_type`, `entity_id` | `UNIQUE(import_job_id, row_number)` |

`journal_lines.account_id` harus berasal dari perusahaan yang sama dengan `journal_entries`. Terapkan composite foreign key `(account_id, company_id)` dengan kolom `company_id` yang didenormalisasi terkontrol, atau validasi service dalam transaksi yang sama.

### 3.4 Konfigurasi pajak

| Tabel | Kolom utama | Constraint |
| --- | --- | --- |
| `tax_types` | `id`, `code`, `name` | `UNIQUE(code)` |
| `tax_objects` | `id`, `tax_type_id`, `code`, `name`, `description` | `UNIQUE(tax_type_id, code)` |
| `tax_rules` | `id`, `tax_object_id`, `version`, `effective_from`, `effective_to`, `calculation_method`, `status`, `created_by` | `UNIQUE(tax_object_id, version)` |
| `tax_rule_conditions` | `id`, `tax_rule_id`, `condition_type`, `operator`, `condition_value` | Index `tax_rule_id` |
| `tax_rule_rates` | `id`, `tax_rule_id`, `rate_type`, `min_base`, `max_base`, `rate_value` | `CHECK (rate_value >= 0)` |
| `tax_rule_references` | `id`, `tax_rule_id`, `regulation_number`, `article`, `description` | Index `tax_rule_id` |
| `tax_profiles` | `id`, `company_id`, `tax_identity`, `pkp_status`, `tax_office` | `UNIQUE(company_id)` |
| `tax_configurations` | `id`, `company_id`, `tax_type_id`, `configuration` | `UNIQUE(company_id, tax_type_id)` |

`tax_rules.status` bernilai `draft`, `active`, atau `retired`. Hanya satu aturan `active` per kombinasi objek dan tanggal berlaku.

### 3.5 Transaksi pajak

| Tabel | Kolom utama | Constraint |
| --- | --- | --- |
| `tax_periods` | `id`, `company_id`, `tax_type_id`, `period_start`, `period_end`, `status` | `UNIQUE(company_id, tax_type_id, period_start)` |
| `tax_transactions` | `id`, `company_id`, `tax_type_id`, `tax_period_id`, `source_type`, `source_id`, `transaction_date`, `status` | Index `(source_type, source_id)`, `tax_period_id` |
| `tax_calculations` | `id`, `tax_transaction_id`, `tax_rule_id`, `rule_version`, `input_snapshot`, `result_snapshot`, `calculated_at`, `approved_at`, `status` | Index `tax_transaction_id` |
| `tax_calculation_lines` | `id`, `calculation_id`, `component`, `tax_base`, `rate`, `amount` | Index `calculation_id` |
| `withholding_documents` | `id`, `company_id`, `tax_transaction_id`, `document_number`, `issued_date`, `status` | `UNIQUE(company_id, document_number)` |
| `tax_invoices` | `id`, `company_id`, `invoice_number`, `tax_date`, `direction`, `status` | `UNIQUE(company_id, invoice_number)`; `direction IN ('out','in')` |
| `tax_invoice_lines` | `id`, `tax_invoice_id`, `description`, `tax_base`, `tax_amount` | Index `tax_invoice_id` |
| `tax_payments` | `id`, `company_id`, `tax_period_id`, `amount`, `payment_date`, `reference`, `status` | Index `tax_period_id` |
| `tax_adjustments` | `id`, `company_id`, `tax_period_id`, `adjustment_type`, `amount`, `reason` | Index `tax_period_id` |

### 3.6 Rekonsiliasi fiskal

| Tabel | Kolom utama | Constraint |
| --- | --- | --- |
| `fiscal_reconciliations` | `id`, `company_id`, `fiscal_year`, `status` | `UNIQUE(company_id, fiscal_year)` |
| `fiscal_adjustments` | `id`, `reconciliation_id`, `account_id`, `adjustment_type`, `amount`, `reason`, `regulation_ref` | `adjustment_type IN ('positive','negative')` |
| `fiscal_adjustment_sources` | `id`, `adjustment_id`, `journal_line_id` | `UNIQUE(adjustment_id, journal_line_id)` |
| `fiscal_losses` | `id`, `company_id`, `fiscal_year`, `original_amount`, `remaining_amount` | `CHECK (remaining_amount >= 0)` |
| `fiscal_loss_utilizations` | `id`, `fiscal_loss_id`, `reconciliation_id`, `utilized_amount` | Index `fiscal_loss_id` |

### 3.7 Pelaporan dan integrasi

| Tabel | Kolom utama | Constraint |
| --- | --- | --- |
| `tax_returns` | `id`, `company_id`, `tax_period_id`, `return_type`, `version`, `status`, `prepared_by`, `reviewed_by`, `approved_by`, `submitted_at` | `UNIQUE(company_id, tax_period_id, return_type, version)` |
| `tax_return_details` | `id`, `tax_return_id`, `field_code`, `amount`, `note` | `UNIQUE(tax_return_id, field_code)` |
| `tax_return_versions` | `id`, `tax_return_id`, `version`, `snapshot`, `created_at` | `UNIQUE(tax_return_id, version)` |
| `tax_submissions` | `id`, `tax_return_id`, `channel`, `external_reference`, `status`, `submitted_at`, `evidence_document_id` | Index `tax_return_id`, `status` |
| `integration_connections` | `id`, `organization_id`, `provider`, `connection_status`, `configuration` | `UNIQUE(organization_id, provider)` |
| `integration_jobs` | `id`, `submission_id`, `job_type`, `status`, `attempts`, `last_error`, `scheduled_at` | Index `status`, `scheduled_at` |
| `integration_logs` | `id`, `integration_job_id`, `request_metadata`, `response_metadata` | Index `integration_job_id` |
| `tax_documents` | `id`, `company_id`, `document_type`, `file_name`, `storage_key`, `mime_type`, `size`, `checksum`, `version`, `visibility`, `uploaded_by` | Index `company_id`, `document_type` |
| `document_relations` | `id`, `document_id`, `entity_type`, `entity_id` | Index `(entity_type, entity_id)` |
| `audit_logs` | `id`, `organization_id`, `user_id`, `action`, `entity_type`, `entity_id`, `changes`, `ip`, `request_id`, `created_at` | Index `(entity_type, entity_id)`, `created_at` |

`visibility` pada `tax_documents` bernilai `internal` atau `client`. Dokumen `client` boleh diakses portal klien.

## 4. Constraint dan index penting

| Entitas | Constraint / index |
| --- | --- |
| `clients` | `UNIQUE(organization_id, client_code)` |
| `companies` | `UNIQUE(client_id, company_code)` |
| `accounts` | `UNIQUE(company_id, code)` |
| `journal_entries` | `UNIQUE(company_id, journal_number)`; index `(company_id, date)` |
| `journal_lines` | Index `journal_entry_id`, `account_id` |
| `tax_periods` | `UNIQUE(company_id, tax_type_id, period_start)` |
| `tax_rules` | `UNIQUE(tax_object_id, version)`; index `(tax_object_id, effective_from, effective_to)` |
| `tax_returns` | `UNIQUE(company_id, tax_period_id, return_type, version)` |
| `tax_invoices` | `UNIQUE(company_id, invoice_number)` |
| `users` | `UNIQUE(organization_id, email)`; FK `role_id` |
| `roles` | `UNIQUE(code)`; index GIN `permissions` |
| `audit_logs` | Index `(entity_type, entity_id)`, `(user_id, created_at)` |

## 5. Aturan integritas

1. **Jurnal seimbang.** Total debit = total kredit, minimal dua baris, divalidasi sebelum posting.
2. **Satu perusahaan.** Akun, jurnal, dan periode dalam satu jurnal harus berasal dari `company_id` yang sama.
3. **Immutable.** `journal_entries` berstatus `posted`, `tax_calculations` berstatus `approved`, `tax_returns` berstatus `submitted`, dan bukti pembayaran tidak boleh diubah isinya.
4. **Reversal.** Koreksi jurnal posted membuat entri baru dengan `reversal_of_id`; tidak menghapus entri lama.
5. **Snapshot.** `tax_calculations` menyimpan `input_snapshot`, `result_snapshot`, `rule_version`, dan `calculated_at`.
6. **Periode.** `accounting_periods.status = 'closed'` menolak jurnal baru kecuali lewat prosedur buka kembali.
7. **Audit.** Perubahan pada entitas penting menulis `audit_logs` dalam transaksi yang sama.
8. **Penghapusan.** Gunakan soft delete (`status = 'archived'`) untuk klien, perusahaan, dan dokumen; jangan hard delete data transaksi.

## 6. Urutan migrasi

1. `organizations`, `users`, `roles`, `sessions`
2. `clients`, `companies`, `branches`, `client_users`, `client_assignments`, `engagements`, `engagement_assignments`
3. `accounts`, `accounting_periods`, `customers`, `suppliers`
4. `journal_entries`, `journal_lines`, `journal_sources`
5. `sales_invoices`, `sales_invoice_lines`, `purchase_invoices`, `purchase_invoice_lines`, `payments`
6. `tax_types`, `tax_objects`, `tax_rules`, `tax_rule_conditions`, `tax_rule_rates`, `tax_rule_references`
7. `tax_profiles`, `tax_configurations`, `tax_periods`
8. `tax_transactions`, `tax_calculations`, `tax_calculation_lines`
9. `withholding_documents`, `tax_invoices`, `tax_invoice_lines`, `tax_payments`, `tax_adjustments`
10. `fiscal_reconciliations`, `fiscal_adjustments`, `fiscal_adjustment_sources`, `fiscal_losses`, `fiscal_loss_utilizations`
11. `tax_returns`, `tax_return_details`, `tax_return_versions`, `tax_submissions`
12. `integration_connections`, `integration_jobs`, `integration_logs`
13. `tax_documents`, `document_relations`, `audit_logs`, `tasks`, `import_jobs`, `import_rows`

Seed awal wajib berisi: organisasi, role dan permission dasar, chart of accounts template, tax types, dan tax rules awal yang sudah divalidasi ahli pajak.

## 7. Catatan

- `input_snapshot` dan `result_snapshot` memakai `jsonb`, tetapi nilai yang dicari atau diagregasi tetap disimpan di kolom relasional.
- `configuration` pada `integration_connections` tidak boleh menyimpan kredensial mentah; gunakan referensi ke secret manager atau nilai terenkripsi.
- Index tambahan ditambahkan berdasarkan query nyata, bukan spekulasi.
