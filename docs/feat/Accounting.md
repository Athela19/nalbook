# Accounting

Status: draft
Modul PRD: FR-03
Terakhir diperbarui: 2026-11-27

## Tujuan

Menjadi sumber utama data transaksi keuangan: chart of accounts, jurnal, buku besar, piutang, utang, aset tetap, dan laporan keuangan dengan double-entry bookkeeping.

## Ruang lingkup

**Termasuk:**

- Chart of Accounts (COA).
- Jurnal manual dan otomatis.
- Buku besar dan neraca saldo.
- Kas dan bank.
- Piutang dan utang.
- Penjualan dan pembelian.
- Pengeluaran.
- Aset tetap.
- Laporan keuangan.
- Import Excel/CSV transaksi.
- Periode akuntansi dan penguncian.

**Tidak termasuk:**

- Perhitungan aturan pajak (lihat `TaxEngine.md`).
- Pengiriman SPT.

## Aktor dan izin

| Aktor | Izin |
| --- | --- |
| Accounting Staff | Buat jurnal draf, posting transaksi |
| Tax Consultant | Lihat dan koreksi melalui reversal |
| Tax Manager | Tutup/buka periode, approval |
| Reviewer | Lihat dan tinjau |
| Auditor | Lihat saja |

## Alur pengguna

1. Staf memilih perusahaan dan periode.
2. Staf mencatat transaksi atau mengimpor Excel/CSV.
3. Sistem mengklasifikasi akun dan membuat baris jurnal.
4. Sistem memvalidasi keseimbangan debit-kredit.
5. Staf memposting jurnal.
6. Buku besar dan laporan diperbarui.
7. Jika ada kesalahan, staf membuat reversal atau adjustment.

## Aturan bisnis

- Setiap transaksi wajib memiliki perusahaan dan periode (`BR-004`).
- Total debit sama dengan total kredit (`BR-005`).
- Jurnal posted tidak dapat dihapus (`BR-006`).
- Periode tertutup menolak transaksi baru (`BR-014`).
- Setiap jurnal otomatis memiliki referensi sumber.
- Koreksi memakai reversal atau adjustment.
- Posting bersifat atomik.

## Data dan relasi

Tabel: `accounts`, `accounting_periods`, `journal_entries`, `journal_lines`, `journal_sources`, invoice, payment, `import_jobs`, `import_rows`.

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| `debit`, `credit` | numeric(18,2) | Salah satu bernilai 0 |
| `journal_number` | text | Unik per perusahaan |
| `status` | text | `draft`, `posted`, `reversed` |
| `period_id` | uuid | Periode akuntansi |

## Endpoint

| Method | Endpoint | Fungsi |
| --- | --- | --- |
| GET/POST | `/companies/{id}/accounts` | COA |
| GET | `/companies/{id}/accounting-periods` | Periode |
| POST | `/companies/{id}/accounting-periods/{periodId}/close` | Tutup periode |
| POST | `/companies/{id}/accounting-periods/{periodId}/reopen` | Buka periode |
| GET/POST | `/journals` | Daftar dan buat jurnal |
| POST | `/journals/{id}/post` | Posting |
| POST | `/journals/{id}/reverse` | Reversal |
| GET | `/accounting/general-ledger` | Buku besar |
| GET | `/accounting/trial-balance` | Neraca saldo |
| GET | `/accounting/statements` | Laporan keuangan |
| GET/POST | `/sales-invoices` | Penjualan |
| GET/POST | `/purchase-invoices` | Pembelian |
| GET/POST | `/payments` | Pembayaran |
| POST | `/imports` | Import Excel/CSV |
| POST | `/imports/{id}/confirm` | Konfirmasi import |

## Komponen UI

| Komponen | Teks Indonesia | Keterangan |
| --- | --- | --- |
| Menu | Pembukuan | Grup navigasi |
| Tombol | Tambah jurnal | Aksi utama |
| Tab | Jurnal · Buku besar · Neraca saldo · Laporan | Halaman pembukuan |
| Tombol | Posting | Finalisasi jurnal |
| Peringatan | Total debit dan kredit harus sama. | Validasi |
| Dialog | Tutup periode? | Konfirmasi |
| Badge | Draf / Terposting / Dibalik | Status jurnal |

## Kriteria selesai

- [ ] COA dapat dikelola per perusahaan.
- [ ] Jurnal seimbang dapat diposting.
- [ ] Jurnal tidak seimbang ditolak dengan pesan jelas.
- [ ] Buku besar dan neraca saldo sesuai jurnal posted.
- [ ] Periode tertutup menolak transaksi.
- [ ] Import Excel/CSV menampilkan pratinjau dan validasi.
- [ ] Reversal menghasilkan jurnal baru, bukan menghapus data.

## Catatan teknis

- Gunakan satu transaksi database untuk jurnal, baris, sumber, dan audit.
- Hitung saldo dari jurnal posted; jangan menyimpan saldo yang dapat melenceng tanpa mekanisme rebuild.
- `journal_sources` mendukung satu sumber ke banyak jurnal.
- Uang selalu string desimal di API dan `NUMERIC` di database.

## Referensi

- `docs/PRD.md` — FR-03, BR-004, BR-005, BR-006, BR-014
- `docs/ERD.md` — 3.3 Akuntansi
- `docs/API.md` — 7.4–7.6
