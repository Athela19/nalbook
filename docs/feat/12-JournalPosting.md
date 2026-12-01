# Journal Posting / Accounting Core

Status: draft
Modul PRD: FR-03
Terakhir diperbarui: 2026-12-01

## Tujuan

Menyediakan inti akuntansi minimal untuk mencatat transaksi dasar dan memposting jurnal agar laporan fiskal (Neraca & Laba Rugi) memiliki basis yang akurat.

## Ruang lingkup

**Termasuk:**
- Chart of Accounts (COA).
- Jurnal manual (double-entry).
- General Ledger dan Trial Balance.
- Posting transaksi secara atomik.
- Periode akuntansi dapat dikunci.
- Jurnal posted tidak dapat dihapus; koreksi reversal atau adjustment.

**Tidak termasuk:**
- Full AR/AP, Sales/Purchase invoice lengkap (fase lanjutan).
- Fixed Assets.

## Aktor dan izin

| Aktor | Izin |
| --- | --- |
| Admin | Kelola COA dan posting jurnal |
| Konsultan | Input jurnal untuk laporan fiskal |

## Alur pengguna

1. Kelola COA (akun aktiva, pasiva, ekuitas, pendapatan, beban).
2. Buat jurnal manual dengan minimal 2 baris, debit = kredit.
3. Posting jurnal → update ledger.
4. Simpan sebagai basis laporan fiskal.

## Aturan bisnis

- Jurnal debit dan kredit harus seimbang (`BR-005`).
- Jurnal posted tidak boleh dihapus langsung (`BR-006`).
- Setiap transaksi akuntansi harus memiliki company dan periode (`BR-004`).

## Data dan relasi

Tabel: `accounts`, `accounting_periods`, `journal_entries`, `journal_lines`, `journal_sources`.

## Endpoint

| Method | Endpoint | Fungsi |
| --- | --- | --- |
| GET | `/api/v1/companies/{id}/accounts` | Daftar COA |
| POST | `/api/v1/companies/{id}/accounts` | Buat akun |
| GET | `/api/v1/journals` | Daftar jurnal |
| POST | `/api/v1/journals` | Buat jurnal |
| POST | `/api/v1/journals/{id}/post` | Posting jurnal |
| GET | `/api/v1/accounting/trial-balance` | Neraca saldo |

## Komponen UI

| Komponen | Teks Indonesia | Keterangan |
| --- | --- | --- |
| Menu | Pembukuan | Navigasi utama |
| Tabel | Jurnal | Akun, debit, kredit |
| Form | Input Jurnal | Form double-entry |

## Kriteria selesai

- [ ] Sistem menghasilkan jurnal yang seimbang.
- [ ] Periode akuntansi dapat dikunci.
- [ ] Jurnal posted tidak dapat dihapus langsung.

## Catatan teknis

- Semua nominal `NUMERIC`, tidak `FLOAT`.
- Posting harus atomik (satu transaksi database).

## Referensi

- `docs/PRD.md` — FR-03, BR-005, BR-006
- `docs/TRD.md` — section 7
