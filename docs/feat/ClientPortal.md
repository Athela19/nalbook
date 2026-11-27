# Client Portal

Status: draft
Modul PRD: Keputusan §12 — portal klien terbatas
Terakhir diperbarui: 2026-11-27

## Tujuan

Memberi klien akses terbatas untuk melihat laporan yang sudah disetujui dan mengunggah dokumen, tanpa membuka data internal kantor konsultan.

## Ruang lingkup

**Termasuk:**

- Login klien terpisah dari area internal.
- Melihat laporan yang sudah disetujui.
- Mengunduh laporan dan dokumen yang dibagikan.
- Mengunggah dokumen pada kategori yang diizinkan.
- Riwayat unggahan dan status peninjauan.
- Profil dan perusahaan yang dapat diakses.

**Tidak termasuk:**

- Melihat jurnal, aturan pajak, atau data klien lain.
- Mengubah data akuntansi atau perpajakan.
- Menyetujui laporan.
- Registrasi mandiri.

## Aktor dan izin

| Aktor | Izin |
| --- | --- |
| Klien viewer | Lihat laporan dan dokumen |
| Klien uploader | Lihat dan unggah dokumen |
| Staf internal | Mengelola akun dan visibilitas dokumen |

## Alur pengguna

1. Staf membuat akun portal dan menghubungkannya ke klien.
2. Klien menerima undangan dan mengatur kata sandi.
3. Klien login ke portal.
4. Klien memilih perusahaan.
5. Klien melihat laporan berstatus disetujui atau selesai.
6. Klien mengunggah dokumen yang diminta.
7. Staf meninjau unggahan; status terlihat oleh klien.

## Aturan bisnis

- Akun portal wajib terhubung ke minimal satu `client_users`.
- Klien hanya melihat data miliknya sesuai `client_id` dan `company_id`.
- Laporan hanya tampil jika berstatus `approved` atau `completed`.
- Dokumen hanya tampil jika `visibility = client`.
- Klien tidak dapat mengubah atau menghapus laporan.
- Unggahan klien masuk sebagai dokumen baru berstatus belum ditinjau.
- Semua akses dan unduhan dicatat di audit log.
- Akun portal tidak dapat mengakses `/api/v1` internal.

## Data dan relasi

Tabel: `client_users`, `clients`, `companies`, `tax_returns`, `tax_documents`, `audit_logs`.

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| `access_level` | enum | `viewer`, `uploader` |
| `visibility` | enum | `client` pada dokumen |
| `status` | text | Status akun portal |
| `client_id` | uuid | Batas data klien |

## Endpoint

| Method | Endpoint | Fungsi |
| --- | --- | --- |
| GET | `/portal/me` | Profil klien |
| GET | `/portal/companies` | Perusahaan yang dapat diakses |
| GET | `/portal/reports` | Laporan disetujui |
| GET | `/portal/reports/{id}/download` | Unduh laporan |
| GET | `/portal/documents` | Dokumen dibagikan |
| POST | `/portal/documents` | Unggah dokumen |
| GET | `/portal/downloads/{id}` | URL unduhan |

## Komponen UI

| Komponen | Teks Indonesia | Keterangan |
| --- | --- | --- |
| Menu | Laporan · Dokumen | Navigasi portal |
| Field | Pilih perusahaan | Jika memiliki lebih dari satu |
| Badge | Disetujui / Selesai | Status laporan |
| Tombol | Unduh | Unduh laporan |
| Tombol | Unggah dokumen | Aksi unggah |
| Pesan | Dokumen berhasil diunggah dan menunggu peninjauan. | Sukses |
| Empty state | Belum ada laporan yang dibagikan. | Tanpa data |

## Kriteria selesai

- [ ] Klien dapat login ke portal tanpa akses ke area internal.
- [ ] Klien hanya melihat perusahaan dan laporan miliknya.
- [ ] Laporan yang belum disetujui tidak tampil.
- [ ] Klien dapat mengunggah dokumen sesuai izin.
- [ ] Status peninjauan unggahan terlihat.
- [ ] Semua akses dan unduhan tercatat.
- [ ] Percobaan akses lintas klien ditolak dan dicatat.

## Catatan teknis

- Gunakan sesi terpisah dan pengecekan `client_id` di setiap query portal.
- Jangan memakai endpoint internal dengan mengganti role; buat jalur portal eksplisit.
- Unduhan memakai URL bertanda tangan berumur pendek.
- Uji keamanan wajib mencakup IDOR dan akses lintas perusahaan.

## Referensi

- `docs/PRD.md` — §1.4 dan §12
- `docs/ERD.md` — 3.1 dan 3.7
- `docs/API.md` — 7.16
- `docs/DESIGN.md` — bagian 11
