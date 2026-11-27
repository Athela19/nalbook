# Tax Calendar

Status: draft
Modul PRD: FR-11
Terakhir diperbarui: 2026-11-27

## Tujuan

Memantau masa pajak, deadline pembayaran dan pelaporan, menugaskan pekerjaan, serta memberi peringatan sebelum jatuh tempo.

## Ruang lingkup

**Termasuk:**

- Kalender masa pajak.
- Deadline pembayaran dan pelaporan.
- Reminder.
- Penugasan tugas, prioritas, dan status.
- Notifikasi overdue.
- Beban kerja konsultan.

**Tidak termasuk:**

- Perhitungan pajak.
- Pengiriman SPT.

## Aktor dan izin

| Aktor | Izin |
| --- | --- |
| Tax Manager | Atur deadline dan penugasan |
| Tax Consultant | Lihat dan kerjakan tugas |
| Reviewer | Lihat tugas terkait |
| Admin | Konfigurasi pengingat |

## Alur pengguna

1. Manager membuka **Kalender**.
2. Sistem menampilkan deadline berdasarkan konfigurasi aturan.
3. Manager menugaskan tugas ke konsultan.
4. Konsultan menerima pengingat.
5. Konsultan memperbarui status tugas.
6. Tugas yang melewati deadline ditandai **Terlambat**.

## Aturan bisnis

- Tanggal jatuh tempo berasal dari konfigurasi aturan, bukan hardcode.
- Deadline mengikuti jenis pajak dan masa pajak.
- Satu tugas memiliki satu penanggung jawab.
- Tugas selesai tidak dapat dikembalikan ke status awal tanpa izin.
- Perubahan deadline tercatat beserta alasan.
- Overdue dihitung dari tanggal jatuh tempo dan status tugas.
- Pengingat dikirim pada H-7, H-3, H-1, dan H+1.

## Data dan relasi

Tabel: `tasks`, `tax_periods`, `users`.

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| `title` | text | Judul tugas |
| `due_date` | date | Jatuh tempo |
| `priority` | enum | `low`, `normal`, `high`, `urgent` |
| `status` | enum | `open`, `in_progress`, `done`, `cancelled` |
| `related_type`, `related_id` | text, uuid | Keterkaitan pekerjaan |

## Endpoint

| Method | Endpoint | Fungsi |
| --- | --- | --- |
| GET | `/tasks` | Daftar tugas |
| POST | `/tasks` | Buat tugas |
| PATCH | `/tasks/{id}` | Ubah tugas |
| POST | `/tasks/{id}/complete` | Selesaikan tugas |
| GET | `/calendar/deadlines` | Daftar jatuh tempo |
| GET | `/calendar/workload` | Beban kerja |

## Komponen UI

| Komponen | Teks Indonesia | Keterangan |
| --- | --- | --- |
| Menu | Kalender | Navigasi utama |
| Tab | Bulan · Daftar · Beban kerja | Tampilan kalender |
| Badge | Terbuka / Dikerjakan / Selesai / Terlambat | Status tugas |
| Filter | Jenis pajak · Penanggung jawab · Status | Filter |
| Tombol | Tandai selesai | Aksi tugas |
| Notifikasi | Tugas jatuh tempo besok. | Pengingat |

## Kriteria selesai

- [ ] Deadline tampil sesuai aturan yang dikonfigurasi.
- [ ] Tugas dapat ditugaskan dan dipantau.
- [ ] Status overdue dihitung otomatis.
- [ ] Pengingat terkirim sesuai jadwal.
- [ ] Beban kerja per konsultan terlihat.
- [ ] Perubahan deadline tercatat dengan alasan.

## Catatan teknis

- Konfigurasi deadline disimpan sebagai data aturan, bukan konstanta di kode.
- Reminder dijalankan oleh worker terjadwal.
- Zona waktu mengikuti Asia/Jakarta untuk penentuan jatuh tempo.
- Hindari mengirim pengingat ganda dengan menyimpan status pengiriman.

## Referensi

- `docs/PRD.md` — FR-11
- `docs/ERD.md` — 3.2 (tasks)
- `docs/API.md` — 7.13
