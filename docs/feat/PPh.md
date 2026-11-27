# PPh

Status: draft
Modul PRD: FR-06
Terakhir diperbarui: 2026-11-27

## Tujuan

Mengelola Pajak Penghasilan: objek pemotongan, tarif, perhitungan, bukti potong, pembayaran, rekapitulasi, dan persiapan data SPT.

## Ruang lingkup

**Termasuk:**

- PPh 21: pegawai, komponen penghasilan, status PTKP, metode perhitungan.
- PPh 22: pemungutan.
- PPh 23: pemotongan jasa dan royalti.
- PPh 25: angsuran.
- PPh 26: wajib pajak luar negeri.
- PPh 4(2): penghasilan final.
- PPh 29: kekurangan pembayaran.
- Bukti potong dan bukti pembayaran.
- Rekap per masa pajak dan status pembayaran.

**Tidak termasuk:**

- PPN (lihat `PPN.md`).
- Pengiriman SPT (lihat `TaxReporting.md`).

## Aktor dan izin

| Aktor | Izin |
| --- | --- |
| Accounting Staff | Input data pegawai dan transaksi |
| Tax Consultant | Hitung, buat bukti potong |
| Tax Manager | Setujui dan rekonsiliasi |
| Reviewer | Tinjau hasil |
| Auditor | Lihat saja |

## Alur pengguna

1. Staf memilih perusahaan, jenis PPh, dan masa pajak.
2. Staf mencatat objek pemotongan atau mengimpor data.
3. Sistem memilih aturan dan menghitung pajak.
4. Staf meninjau hasil dan menerbitkan bukti potong.
5. Staf mencatat pembayaran pajak.
6. Sistem menyusun rekapitulasi per masa.
7. Data siap dipakai untuk SPT.

## Aturan bisnis

- Setiap kewajiban pajak terhubung ke masa pajak (`BR-009`).
- Perhitungan mengacu aturan yang berlaku pada periode transaksi (`BR-007`).
- Hasil perhitungan menyimpan versi aturan (`BR-008`).
- Bukti potong memiliki nomor unik per perusahaan.
- PPh 21 memakai status PTKP dan parameter yang berlaku pada periode.
- Tarif berbeda untuk pihak dengan NPWP dan tanpa NPWP bila diatur.
- Pembayaran tidak boleh melebihi kewajiban tanpa alasan yang tercatat.
- Koreksi memakai pembatalan atau bukti potong pengganti.

## Data dan relasi

Tabel: `tax_transactions`, `tax_calculations`, `tax_calculation_lines`, `withholding_documents`, `tax_payments`, `tax_adjustments`.

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| `document_number` | text | Nomor bukti potong |
| `component` | text | Komponen perhitungan |
| `tax_base` | numeric | Dasar pemotongan |
| `rate` | numeric | Tarif |
| `amount` | numeric | Nilai pajak |

## Endpoint

| Method | Endpoint | Fungsi |
| --- | --- | --- |
| GET | `/tax/pph/employees` | Daftar pegawai |
| POST | `/tax/pph/employees` | Tambah pegawai |
| GET | `/tax/pph/withholding-documents` | Daftar bukti potong |
| POST | `/tax/pph/withholding-documents` | Buat bukti potong |
| GET | `/tax/pph/withholding-documents/{id}` | Detail |
| GET | `/tax/pph/summary` | Rekap PPh |
| POST | `/tax/calculations` | Hitung PPh |
| GET/POST | `/tax/payments` | Pembayaran pajak |
| POST | `/tax/adjustments` | Koreksi |

## Komponen UI

| Komponen | Teks Indonesia | Keterangan |
| --- | --- | --- |
| Menu | PPh | Di bawah Pajak |
| Tab | PPh 21 · PPh 23 · PPh Final · Lainnya | Jenis pajak |
| Tombol | Hitung pajak | Aksi kalkulasi |
| Tombol | Terbitkan bukti potong | Finalisasi |
| Badge | Draf / Terbit / Dibayar / Dikoreksi | Status |
| Panel | Rekap masa pajak | Total kewajiban dan pembayaran |

## Kriteria selesai

- [ ] PPh 21 dan PPh 23 dapat dihitung sesuai aturan.
- [ ] Bukti potong dapat diterbitkan dan diunduh.
- [ ] Rekap per masa menampilkan kewajiban, pembayaran, dan sisa.
- [ ] Perubahan tarif tidak mengubah hasil historis.
- [ ] Koreksi tercatat dan tidak menghapus bukti lama.
- [ ] Golden test untuk kasus PPh tersedia.

## Catatan teknis

- Parameter PPh 21 (PTKP, lapisan tarif) adalah data aturan, bukan hardcode.
- Simpan komponen perhitungan di `tax_calculation_lines` agar dapat diaudit.
- Bukti potong yang sudah terbit bersifat immutable.

## Referensi

- `docs/PRD.md` — FR-06, BR-007, BR-008, BR-009
- `docs/ERD.md` — 3.4–3.5
- `docs/API.md` — 7.9
