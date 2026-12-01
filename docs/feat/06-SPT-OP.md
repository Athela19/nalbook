# Annual Personal SPT (SPT OP)

Status: draft
Modul PRD: FR-09
Terakhir diperbarui: 2026-12-01

## Tujuan

Menyusun, meninjau, menyetujui, dan melaporkan SPT Tahunan Orang Pribadi (1770, 1770-S, 1770-SS) dengan bukti penerimaan elektronik (BPE) dari DJP.

## Ruang lingkup

**Termasuk:**
- Generate SPT Tahunan Orang Pribadi dari data Fiscal Report + Tax Engine.
- Validasi kelengkapan data.
- Konfirmasi hasil ke client di luar aplikasi.
- Pelaporan ke DJP dan simpan BPE.
- Arsip SPT dan BPE.

**Tidak termasuk:**
- SPT Masa PPh/PPN (fase lanjutan).

## Aktor dan izin

| Aktor | Izin |
| --- | --- |
| Konsultan | Susun SPT OP |
| Supervisor | Review dan approve internal |
| Tax Manager / Partner | Setujui SPT yang akan dikirim |

## Alur pengguna (SPT Tahunan OP — Consultant-Managed)

1. **Staff memilih client dan tahun pajak** — Staff membuka menu Client Management, memilih client, pilih tahun pajak, dan membuat draft SPT. Sistem mencatat staff yang bertanggung jawab.

2. **Pengumpulan Dokumen** — Staff mengumpulkan dokumen dari client di luar aplikasi (misalnya WhatsApp/Email), lalu mengunggah ke Document Management. Sistem mencatat jenis dokumen, tahun pajak, tanggal penerimaan, dan staff yang mengunggah.

3. **Validasi Kelengkapan Dokumen** — Staff memeriksa kelengkapan dan konsistensi dokumen. Jika ada kekurangan, staff menghubungi client untuk melengkapi atau memberikan klarifikasi. Dokumen tambahan yang diterima kembali diunggah ke sistem dan dikaitkan dengan draft SPT.

4. **Input Data Perpajakan** — Staff menginput data wajib pajak, penghasilan, bukti potong, kredit pajak, harta, dan utang ke dalam draft SPT. Setiap informasi dapat ditelusuri ke dokumen sumbernya.

5. **Perhitungan Pajak** — Sistem menjalankan perhitungan pajak melalui Tax Engine berdasarkan ketentuan berlaku. Hasil disimpan sebagai kalkulasi sementara yang masih dapat diperiksa dan diperbaiki.

6. **Pemeriksaan oleh Staff** — Staff memeriksa keseluruhan data dan hasil perhitungan, membandingkan dengan dokumen asli. Jika ditemukan ketidaksesuaian, staff melakukan koreksi dan menjalankan ulang perhitungan. Setiap perubahan dicatat dalam Audit Log.

7. **Review dan Persetujuan Supervisor** — Supervisor memeriksa kelengkapan data, dokumen pendukung, klasifikasi penghasilan, dan hasil perhitungan. Jika perlu revisi, SPT dikembalikan kepada staff. Jika disetujui, status berubah menjadi menunggu konfirmasi client.

8. **Konfirmasi Hasil ke Client** — Staff menyampaikan ringkasan hasil penyusunan kepada client di luar aplikasi. Setelah client memberikan konfirmasi atau persetujuan, staff mencatat bukti konfirmasi tersebut ke dalam aplikasi.

9. **Pelaporan ke DJP** — Staff yang berwenang melakukan pelaporan melalui kanal resmi DJP. Sistem mencatat status "sedia dilaporkan" dan mengubah status SPT menjadi sedang pelaporan. Jika berhasil, **Bukti Penerimaan Elektronik (BPE)** atau bukti penerimaan resmi disimpan di sistem. Sistem tidak boleh mengubah status menjadi berhasil dilaporkan sebelum bukti penerimaan valid tersimpan.

10. **Pengarsipan dan Selesai** — Setelah pelaporan berhasil dan semua dokumen tersimpan, status SPT diubah menjadi `Completed`. Dokumen final, BPE, hasil perhitungan, dan riwayat pemeriksaan diarsipkan.

## Aturan bisnis

- Satu SPT per kombinasi klien, tahun pajak, jenis, dan versi.
- `submitted` tidak sama dengan `accepted`.
- Persetujuan internal ≠ konfirmasi client.
- BPE wajib tersimpan sebelum status `Completed`.
- Penyusun tidak boleh menyetujui pekerjaannya sendiri bila pemisahan tugas aktif.
- Status dan transisi dicatat di audit log.
- Client tidak memiliki login ke aplikasi; semua aktivitas operasional dilakukan oleh staff.

## Data dan relasi

Tabel: `tax_returns`, `tax_return_details`, `tax_return_versions`, `tax_submissions`.

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| `return_type` | text | Jenis SPT (1770, 1770-S, 1770-SS) |
| `version` | integer | Versi SPT |
| `status` | text | Status pelaporan |
| `field_code` | text | Kode field SPT |
| `snapshot` | jsonb | Isi SPT per versi |
| `external_reference` | text | Nomor referensi DJP/PJAP |
| `client_confirmation` | boolean | Status konfirmasi client (dari luar sistem) |
| `billing_id` | text | ID Billing untuk pembayaran pajak |

## Endpoint

| Method | Endpoint | Fungsi |
| --- | --- | --- |
| GET/POST | `/tax/returns` | Daftar dan buat SPT OP |
| GET/PATCH | `/tax/returns/{id}` | Detail dan ubah draf |
| POST | `/tax/returns/{id}/review` | Kirim ke tinjauan |
| POST | `/tax/returns/{id}/approve` | Setujui |
| POST | `/tax/returns/{id}/reject` | Tolak |
| POST | `/tax/returns/{id}/submit` | Kirim ke DJP |
| GET | `/tax/returns/{id}/versions` | Riwayat versi |
| POST | `/tax/returns/{id}/billing-id` | Buat ID Billing |
| GET | `/tax/returns/{id}/bpe` | Ambil BPE |

## Komponen UI

| Komponen | Teks Indonesia | Keterangan |
| --- | --- | --- |
| Menu | SPT OP | Navigasi utama |
| Badge | Draf / Ditinjau / Disetujui / Dikirim / Diterima / Ditolak | Status |
| Panel | BPE | Bukti Penerimaan Elektronik |
| Panel | ID Billing | Nomor billing untuk pembayaran |

## Kriteria selesai

- [ ] SPT OP dapat disusun dari data transaksi dan dokumen.
- [ ] BPE tersimpan setelah pelaporan berhasil.
- [ ] Versi SPT dapat ditelusuri.
- [ ] ID Billing dibuat sebelum pelaporan.

## Catatan teknis

- `submit` wajib idempotent dan memakai outbox.
- Simpan snapshot SPT saat status berubah ke `submitted`.
- BPE (Bukti Penerimaan Elektronik) adalah bukti pelaporan yang valid dari DJP.

## Referensi

- `docs/PRD.md` — FR-09, BR-010, BR-011
- `docs/ERD.md` — 3.7
- `docs/API.md` — 7.11