# Document Management & BPE

Status: draft
Modul PRD: FR-08
Terakhir diperbarui: 2026-12-01

## Tujuan

Menyimpan dan mengelola dokumen perpajakan: bukti potong, bukti pembayaran, SPT, BPE, dokumen pendukung, serta arsip versi.

## Ruang lingkup

**Termasuk:**
- Upload file.
- Kategorisasi dokumen (bukti potong, bukti bayar, SPT, BPE, surat DJP).
- Pencarian dan versioning.
- Metadata dan document access control.
- Relasi dokumen ke entitas (client, company, tax_return).
- Arsip BPE setelah pelaporan.

**Tidak termasuk:**
- Unduh tidak terbatas (harus signed URL masa berlaku singkat).

## Aktor dan izin

| Aktor | Izin |
| --- | --- |
| Konsultan | Unggah dan kategorikan dokumen |
| Supervisor | Review dokumen |
| Auditor | Lihat dan unduh |

## Alur pengguna

1. Unggah dokumen → simpan object storage.
2. Tentukan kategori, tahun pajak, dan entitas terkait.
3. Simpan metadata dan versikan.
4. Arsip BPE setelah pelaporan berhasil.

## Aturan bisnis

- Setiap dokumen terhubung ke entitas dan periode pajak.
- BPE wajib tersimpan setelah pelaporan.
- Dokumen dilepas dengan soft delete (status archived).

## Data dan relasi

Tabel: `tax_documents`, `document_relations`.

## Endpoint

| Method | Endpoint | Fungsi |
| --- | --- | --- |
| GET | `/api/v1/documents` | Daftar dokumen |
| POST | `/api/v1/documents` | Unggah dokumen |
| GET | `/api/v1/documents/{id}` | Metadata |
| GET | `/api/v1/documents/{id}/download` | URL unduhan bertanda tangan |
| PATCH | `/api/v1/documents/{id}` | Ubah metadata |
| POST | `/api/v1/documents/{id}/versions` | Unggah versi baru |

## Komponen UI

| Komponen | Teks Indonesia | Keterangan |
| --- | --- | --- |
| Menu | Dokumen | Navigasi utama |
| Tombol | Unggah Dokumen | Form upload |
| Badge | Kategori | Bukti Potong / Bukti Bayar / BPE / SPT |

## Kriteria selesai

- [ ] Upload file berhasil dan tersimpan di object storage.
- [ ] BPE tersimpan sebagai dokumen arsip.
- [ ] Unduh pakai signed URL.

## Catatan teknis

- Object storage privat; kredensial tidak disimpan di repo.

## Referensi

- `docs/PRD.md` — FR-08, BR-011
- `docs/TRD.md` — section 10 (portal klien dihapus dari scope)
