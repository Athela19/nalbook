# Tax Engine

Status: draft
Modul PRD: FR-04
Terakhir diperbarui: 2026-11-27

## Tujuan

Menyediakan mesin perhitungan pajak generik yang terversi, dapat diaudit, dan tidak berubah hasil historisnya ketika aturan diperbarui.

## Ruang lingkup

**Termasuk:**

- Jenis dan objek pajak.
- Aturan pajak dengan versi, kondisi, tarif, dan referensi regulasi.
- Evaluasi aturan berdasarkan tanggal dan kondisi transaksi.
- Snapshot input, output, versi aturan, dan waktu kalkulasi.
- Persetujuan hasil kalkulasi.
- Dukungan PPh 21, 22, 23, 25, 26, 4(2), 29, dan PPN pada level engine.

**Tidak termasuk:**

- Implementasi rinci tiap jenis pajak (ada di `PPh.md` dan `PPN.md`).
- Pengiriman SPT ke DJP.

## Aktor dan izin

| Aktor | Izin |
| --- | --- |
| Tax Manager | Buat, aktifkan, pensiunkan aturan |
| Tax Consultant | Hitung pajak, lihat aturan aktif |
| Reviewer | Tinjau dan setujui hasil |
| Auditor | Lihat aturan dan snapshot |
| Super Admin | Konfigurasi teknis |

## Alur pengguna

```text
Input transaksi
  → tentukan tax object
  → pilih aturan yang berlaku pada tanggal transaksi
  → evaluasi kondisi
  → hitung base, rate, amount
  → simpan snapshot + versi aturan
  → tinjau dan setujui
```

## Aturan bisnis

- Setiap aturan memiliki `effective_from`, `effective_to`, versi, dan referensi hukum.
- Hanya satu aturan aktif untuk kombinasi objek dan tanggal.
- Aturan yang sudah dipakai tidak boleh diubah; buat versi baru (`BR-015`).
- Hasil kalkulasi menyimpan versi aturan (`BR-008`).
- Perhitungan mengacu aturan yang berlaku untuk periode transaksi (`BR-007`).
- Perubahan tarif tidak mengubah hasil yang sudah disetujui.
- Pembulatan ditentukan per jenis pajak dan diuji dengan golden test.
- Aturan baru wajib divalidasi ahli pajak sebelum aktif di production.

## Data dan relasi

Tabel: `tax_types`, `tax_objects`, `tax_rules`, `tax_rule_conditions`, `tax_rule_rates`, `tax_rule_references`, `tax_transactions`, `tax_calculations`, `tax_calculation_lines`.

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| `calculation_method` | text | `fixed`, `tiered`, `conditional` |
| `condition_type` | text | Misalnya status PKP, jenis lawan transaksi |
| `rate_value` | numeric | Tarif desimal, misalnya `0.11` |
| `input_snapshot` | jsonb | Input saat kalkulasi |
| `result_snapshot` | jsonb | Output saat kalkulasi |

## Endpoint

| Method | Endpoint | Fungsi |
| --- | --- | --- |
| GET | `/tax/types` | Daftar jenis pajak |
| GET | `/tax/objects` | Daftar objek pajak |
| GET/POST | `/tax/rules` | Daftar dan buat aturan |
| GET/PATCH | `/tax/rules/{id}` | Detail dan ubah draf |
| POST | `/tax/rules/{id}/activate` | Aktifkan aturan |
| POST | `/tax/rules/{id}/retire` | Pensiunkan aturan |
| POST | `/tax/calculations` | Hitung pajak |
| GET | `/tax/calculations/{id}` | Detail hasil |
| POST | `/tax/calculations/{id}/approve` | Setujui hasil |
| POST | `/tax/calculations/{id}/recalculate` | Versi baru |

## Komponen UI

| Komponen | Teks Indonesia | Keterangan |
| --- | --- | --- |
| Menu | Aturan pajak | Di bawah Pengaturan |
| Tab | Aturan · Kondisi · Tarif · Referensi | Detail aturan |
| Field | Berlaku mulai | Tanggal efektif |
| Field | Versi | Nomor versi |
| Badge | Draf / Aktif / Pensiun | Status aturan |
| Panel | Jejak kalkulasi | Snapshot dan versi |

## Kriteria selesai

- [ ] Aturan dapat dibuat dengan kondisi dan tarif.
- [ ] Sistem memilih aturan yang tepat berdasarkan tanggal.
- [ ] Hasil kalkulasi menyimpan snapshot dan versi.
- [ ] Aturan yang sudah dipakai tidak dapat diubah.
- [ ] Perubahan aturan tidak mengubah hasil historis.
- [ ] Golden test tersedia untuk setiap jenis pajak.

## Catatan teknis

- Evaluator aturan berada di `lib/tax/engine`; aturan spesifik di modul pajak masing-masing.
- Jangan membuat satu file kalkulator untuk semua pajak.
- Simpan `rate` sebagai desimal presisi tinggi; jangan memakai float.
- Hasil kalkulasi adalah immutable setelah `approved`.

## Referensi

- `docs/PRD.md` — FR-04, BR-007, BR-008, BR-015
- `docs/ERD.md` — 3.4–3.5
- `docs/API.md` — 7.7–7.8
