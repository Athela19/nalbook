# Client & Company Management

Status: draft
Modul PRD: FR-01, FR-02
Terakhir diperbarui: 2026-12-01

## Tujuan

Mengelola identitas dan portofolio klien (Individu / Badan) dan perusahaan wajib pajak. Satu klien dapat memiliki beberapa perusahaan.

## Ruang lingkup

**Termasuk:**
- CRUD klien (client_code, client_type, name, NPWP/NIK, alamat, kontak, status, assigned_consultant).
- CRUD perusahaan (company_code, legal_name, npwp, pkp_status, address, tax_office, business_type).
- Assignment konsultan ke klien.
- Riwayat perubahan data.

**Tidak termasuk:**
- Portal klien (dihapus dari scope).
- Permintaan tenant mandiri.

## Aktor dan izin

| Aktor | Izin |
| --- | --- |
| Admin | CRUD klien dan perusahaan |
| Konsultan | Baca dan input data klien yang ditugaskan |

## Alur pengguna

1. Admin membuat klien → setting NIK/NPWP, client_type (individual/corporate).
2. Admin membuat perusahaan di dalam klien → setting tax_office, pkp_status.
3. Admin assigning konsultan ke klien/perusahaan.

## Aturan bisnis

- Satu klien dapat memiliki beberapa perusahaan.
- NPWP/NIK unik per klien.
- Client memiliki identitas wajib pajak.

## Data dan relasi

Tabel: `clients`, `companies`, `branches`, `client_assignments`.

## Endpoint

| Method | Endpoint | Fungsi |
| --- | --- | --- |
| GET | `/api/v1/clients` | Daftar klien |
| POST | `/api/v1/clients` | Buat klien |
| GET | `/api/v1/clients/{id}` | Detail klien |
| PATCH | `/api/v1/clients/{id}` | Ubah klien |
| POST | `/api/v1/clients/{id}/archive` | Arsipkan klien |
| GET | `/api/v1/clients/{id}/companies` | Daftar perusahaan klien |
| GET | `/api/v1/companies` | Daftar perusahaan |
| POST | `/api/v1/companies` | Buat perusahaan |
| GET | `/api/v1/companies/{id}` | Detail perusahaan |
| PATCH | `/api/v1/companies/{id}` | Ubah perusahaan |
| POST | `/api/v1/companies/{id}/archive` | Arsipkan perusahaan |

## Komponen UI

| Komponen | Teks Indonesia | Keterangan |
| --- | --- | --- |
| Menu | Klien | Daftar dan detail klien |
| Tabel | Klien | Client code, NIK/NPWP, status |

## Kriteria selesai

- [ ] Admin dapat membuat klien dan perusahaan.
- [ ] Konsultan dapat ditugaskan untuk menangani klien.
- [ ] Client_type individual/corporate terbaca.

## Catatan teknis

- Database constraint: `UNIQUE(organization_id, client_code)`, `UNIQUE(client_id, company_code)`.

## Referensi

- `docs/PRD.md` — FR-01, FR-02, §12
- `docs/ERD.md` — 3.2
