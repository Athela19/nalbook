# Tax Engine Minimal

Status: draft
Modul PRD: FR-04
Terakhir diperbarui: 2026-12-01

## Tujuan

Mesin perhitungan pajak untuk PPh Orang Pribadi (tarif progresif + PTKP) dan PPh Badan (PPh Final 0,5% UMKM atau tarif umum 22%), dengan versioning aturan sehingga hasil historis tidak berubah saat aturan berubah.

## Ruang lingkup

**Termasuk:**
- Aturan pajak dengan versi, effectif date, dan referensi hukum.
- Perhitungan PPh OP: penghasilan bruto, neto, pengurangan, PTKP, PPh terutang, kredit pajak.
- Perhitungan PPh Badan: PPh Final 0,5% dari omzet (UMKM) atau 22% (umum).
- Snapshots input dan output kalkulasi.

**Tidak termasuk:**
- PPh 21, 22, 23, 25, 26, 4(2), 29 (fase lanjutan).
- PPN.

## Aktor dan izin

| Aktor | Izin |
| --- | --- |
| Konsultan | Jalankan perhitungan pajak |
| Supervisor | Tinjau hasil perhitungan |

## Alur pengguna

1. Pilih aturan yang berlaku untuk tahun pajak.
2. Masukkan input (omzet, penghasilan, bukti potong, kredit pajak, dst).
3. Sistem menghitung pajak dan menyimpan snapshot.
4. Supervisor meninjau dan menyetujui hasil.

## Aturan bisnis

- Hasil kalkulasi menyimpan snapshot input, output, versi aturan, dan waktu kalkulasi (`BR-008`).
- Perubahan tarif tidak mengubah hasil kalkulasi historis (`BR-015`).
- Semua nominal `NUMERIC`, pembulatan per jenis pajak.

## Data dan relasi

Tabel: `tax_types`, `tax_objects`, `tax_rules`, `tax_rule_conditions`, `tax_rule_rates`, `tax_rule_references`, `tax_calculations`, `tax_calculation_lines`.

## Endpoint

| Method | Endpoint | Fungsi |
| --- | --- | --- |
| POST | `/api/v1/tax/calculations` | Hitung pajak |
| GET | `/api/v1/tax/calculations/{id}` | Detail hasil kalkulasi |
| POST | `/api/v1/tax/calculations/{id}/approve` | Setujui hasil |
| POST | `/api/v1/tax/calculations/{id}/recalculate` | Hitung ulang versi baru |

## Komponen UI

| Komponen | Teks Indonesia | Keterangan |
| --- | --- | --- |
| Form | Input Pajak | Omzet, bukti potong, kredit pajak |
| Badge | Status | Dikalkulasi / Disetujui |

## Kriteria selesai

- [ ] PPh OP hitung berdasarkan tarif progresif + PTKP.
- [ ] PPh Badan hitung PPh Final 0,5% atau 22%.
- [ ] Hasil perhitungan menyimpan versi aturan.

## Catatan teknis

- `input_snapshot` dan `result_snapshot` menggunakan JSONB.
- Evaluasi aturan tidak boleh sekadar perkalian nilai dengan tarif; pendukung kondisi dan tarif bertingkat.

## Referensi

- `docs/PRD.md` — FR-04, BR-008, BR-015
- `docs/ERD.md` — 3.4
