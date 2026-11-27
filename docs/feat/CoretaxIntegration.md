# Coretax Integration

Status: draft
Modul PRD: FR-10
Terakhir diperbarui: 2026-11-27

## Tujuan

Menyediakan adapter terisolasi untuk integrasi dengan DJP Coretax atau PJAP resmi, sehingga perubahan mekanisme eksternal tidak memengaruhi modul perpajakan inti.

## Ruang lingkup

**Termasuk:**

- Membuat dokumen dengan format yang didukung.
- Import dan export data.
- Validasi sebelum pengiriman.
- Integrasi melalui PJAP berotorisasi.
- Pelacakan proses pengiriman.
- Penyimpanan nomor referensi dan bukti penerimaan.
- Sinkronisasi status bila tersedia.

**Tidak termasuk:**

- Implementasi sebelum akses resmi dan spesifikasi teknis terverifikasi.
- Koneksi tidak resmi atau scraping.

## Status

Fitur ini **ditunda** sampai mekanisme akses resmi, spesifikasi teknis, dan mitra integrasi tersedia. Dokumen tetap berstatus `draft`.

## Aktor dan izin

| Aktor | Izin |
| --- | --- |
| Super Admin | Konfigurasi koneksi |
| Admin pelaporan | Menjalankan pengiriman |
| Tax Manager | Melihat status dan bukti |
| Auditor | Melihat log |

## Alur pengguna

1. Admin mengonfigurasi koneksi dan mengujinya.
2. Sistem menyiapkan payload dari SPT yang sudah disetujui.
3. Sistem memvalidasi payload.
4. Job pengiriman dibuat di outbox.
5. Worker mengirim ke kanal resmi.
6. Sistem menyimpan referensi dan bukti.
7. Status diperbarui menjadi **Dikirim** atau **Gagal**.
8. Jika tersedia, status penerimaan disinkronkan.

## Aturan bisnis

- Hanya SPT berstatus `approved` yang dapat dikirim.
- Pengiriman wajib idempotent.
- Kredensial tidak boleh disimpan sebagai teks biasa.
- Kegagalan eksternal tidak membatalkan data internal.
- Setiap percobaan dan respons dicatat di `integration_logs`.
- Retry memakai backoff dan batas percobaan.
- Bukti penerimaan disimpan sebagai dokumen immutable.
- Adapter tidak boleh berisi aturan pajak.

## Data dan relasi

Tabel: `integration_connections`, `integration_jobs`, `integration_logs`, `tax_submissions`.

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| `provider` | text | `coretax` atau `pjap` |
| `connection_status` | text | Status koneksi |
| `job_type` | text | Jenis pengiriman |
| `attempts` | integer | Jumlah percobaan |
| `external_reference` | text | Nomor referensi eksternal |

## Endpoint

| Method | Endpoint | Fungsi |
| --- | --- | --- |
| GET/POST | `/integrations/connections` | Daftar dan simpan koneksi |
| POST | `/integrations/connections/{id}/test` | Uji koneksi |
| GET | `/integrations/jobs` | Daftar job |
| GET | `/integrations/jobs/{id}` | Detail job |
| POST | `/integrations/jobs/{id}/retry` | Ulangi job |

## Komponen UI

| Komponen | Teks Indonesia | Keterangan |
| --- | --- | --- |
| Menu | Integrasi | Di bawah Pengaturan |
| Panel | Koneksi DJP/PJAP | Status dan pengujian |
| Tabel | Riwayat pengiriman | Job dan status |
| Badge | Menunggu / Diproses / Berhasil / Gagal | Status job |
| Tombol | Coba lagi | Retry job gagal |
| Pesan | Koneksi berhasil diuji. | Hasil uji |

## Kriteria selesai

- [ ] Koneksi dapat dikonfigurasi dan diuji.
- [ ] Payload divalidasi sebelum dikirim.
- [ ] Job dibuat lewat outbox dan tidak memblokir transaksi.
- [ ] Retry tidak menghasilkan pengiriman ganda.
- [ ] Referensi dan bukti tersimpan.
- [ ] Log tidak memuat kredensial.

## Catatan teknis

- Gunakan pola adapter: `CoretaxAdapter` dan `PjapAdapter` dengan kontrak yang sama.
- Kredensial disimpan sebagai referensi ke secret manager.
- Spesifikasi payload mengikuti dokumentasi resmi yang berlaku.
- Sediakan mode simulasi untuk pengujian tanpa koneksi nyata.

## Referensi

- `docs/PRD.md` — FR-10
- `docs/ERD.md` — 3.7
- `docs/API.md` — 7.15
- `docs/TRD.md` — bagian 3 dan 11
