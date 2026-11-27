# Engagement Management

Status: draft
Modul PRD: FR-02
Terakhir diperbarui: 2026-11-27

## Tujuan

Mengelola penugasan jasa konsultasi untuk setiap perusahaan, termasuk ruang lingkup, periode, PIC, deadline, dan progres pekerjaan.

## Ruang lingkup

**Termasuk:**

- Jenis engagement: kepatuhan bulanan/tahunan, pembukuan, advisory, review, dan pendampingan pemeriksaan.
- Ruang lingkup pekerjaan.
- Perusahaan yang ditangani.
- Periode layanan dan deadline.
- PIC dan anggota tim.
- Progres pekerjaan.

**Tidak termasuk:**

- Penagihan jasa (fase lanjutan).
- Perubahan otomatis status SPT.

## Aktor dan izin

| Aktor | Izin |
| --- | --- |
| Tax Manager | Buat dan ubah engagement, atur PIC |
| Tax Consultant | Lihat engagement yang ditugaskan |
| Director / Partner | Lihat seluruh engagement |
| Reviewer | Lihat dan tinjau pekerjaan terkait |

## Alur pengguna

1. Manager membuka **Engagement → Tambah**.
2. Manager memilih perusahaan dan jenis layanan.
3. Manager mengisi periode, ruang lingkup, dan deadline.
4. Manager memilih PIC dan anggota tim.
5. Sistem membuat daftar pekerjaan sesuai ruang lingkup.
6. Progres diperbarui dari status pekerjaan dan tugas.

## Aturan bisnis

- Engagement terikat pada satu `company_id`.
- Satu perusahaan dapat memiliki beberapa engagement dengan jenis berbeda.
- `start_date` harus lebih kecil atau sama dengan `end_date`.
- Anggota tim harus memiliki akses ke klien terkait.
- Deadline engagement tidak boleh lebih awal dari periode layanan.
- Engagement yang selesai tidak dapat diubah tanpa izin manager.

## Data dan relasi

Tabel: `engagements`, `engagement_assignments`, `tasks`.

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| `service_type` | enum | Jenis layanan |
| `scope` | jsonb | Daftar pekerjaan |
| `start_date`, `end_date` | date | Periode layanan |
| `pic_id` | uuid | Penanggung jawab |
| `status` | text | `draft`, `active`, `completed`, `cancelled` |

## Endpoint

| Method | Endpoint | Fungsi |
| --- | --- | --- |
| GET | `/engagements` | Daftar engagement |
| POST | `/engagements` | Buat engagement |
| GET | `/engagements/{id}` | Detail engagement |
| PATCH | `/engagements/{id}` | Ubah engagement |
| POST | `/engagements/{id}/assignments` | Tambah anggota |
| DELETE | `/engagements/{id}/assignments/{userId}` | Hapus anggota |
| GET | `/engagements/{id}/progress` | Progres pekerjaan |

## Komponen UI

| Komponen | Teks Indonesia | Keterangan |
| --- | --- | --- |
| Tombol | Tambah engagement | Aksi utama |
| Field | Jenis layanan | Dropdown |
| Field | Ruang lingkup | Multi-pilih pekerjaan |
| Field | Penanggung jawab | Pilih konsultan |
| Badge | Aktif / Selesai / Dibatalkan | Status |
| Panel | Progres pekerjaan | Ringkasan status |

## Kriteria selesai

- [ ] Engagement dapat dibuat untuk perusahaan yang dipilih.
- [ ] Ruang lingkup dan PIC tersimpan.
- [ ] Anggota tim hanya dari user yang punya akses klien.
- [ ] Progres menampilkan pekerjaan selesai dan tersisa.
- [ ] Perubahan penting tercatat di audit log.

## Catatan teknis

- `scope` menyimpan kode pekerjaan yang stabil, bukan teks bebas.
- Deadline mengacu pada konfigurasi kalender pajak (`TaxCalendar.md`).
- Progress dihitung dari agregasi pekerjaan, bukan input manual angka persen.

## Referensi

- `docs/PRD.md` — FR-02
- `docs/ERD.md` — 3.2 Klien dan engagement
- `docs/API.md` — 7.3 Engagement
