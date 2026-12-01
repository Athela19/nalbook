# Tax Calendar & Deadlines

Status: draft
Modul PRD: FR-11
Terakhir diperbarui: 2026-12-01

## Tujuan

Mengelola kalender tenggat pelaporan pajak (SPT Tahunan OP dan BADAN), reminder, dan beban kerja konsultan per klien.

## Ruang lingkup

**Termasuk:**
- Kalender masa/tahun pajak.
- Tenggat pelaporan SPT Tahunan.
- Reminder.
- Assign tugas ke konsultan.
- Beban kerja konsultan per klien.

**Tidak termasuk:**
- Tenggat PPN/PPh Masa (fase lanjutan).

## Aktor dan izin

| Aktor | Izin |
| --- | --- |
| Admin | Tentukan tenggat dari konfigurasi aturan |
| Konsultan | Lihat tugas dan tenggat yang ditugaskan |

## Alur pengguna

1. Sistem menampilkan kalender tenggat SPT Tahunan per client.
2. Tugas ditugaskan ke konsultan.
3. Reminder saat mendekati tenggat.
4. Overdue notification.

## Aturan bisnis

- Tanggal jatuh tempo berasal dari konfigurasi aturan yang tervalidasi, bukan hardcode kalender.
- Setiap kewajiban pajak terhubung dengan periode pajak (`BR-009`).

## Data dan relasi

Tabel: `tasks`.

## Endpoint

| Method | Endpoint | Fungsi |
| --- | --- | --- |
| GET | `/api/v1/tasks` | Daftar tugas |
| POST | `/api/v1/tasks` | Buat tugas |
| PATCH | `/api/v1/tasks/{id}` | Ubah tugas |
| POST | `/api/v1/tasks/{id}/complete` | Selesaikan tugas |
| GET | `/api/v1/calendar/deadlines` | Daftar tenggat |
| GET | `/api/v1/calendar/workload` | Beban kerja konsultan |

## Komponen UI

| Komponen | Teks Indonesia | Keterangan |
| --- | --- | --- |
| Menu | Kalender Pajak | Navigasi utama |
| Badge | Tenggat | Tenang / Perlu Perhatian / Overdue |

## Kriteria selesai

- [ ] Tenggat SPT Tahunan ditampilkan dan dapat dicari.
- [ ] Reminder terkirim saat mendekati tenggat.

## Catatan teknis

- Tidak ada hardcode tanggal; semua dari konfigurasi aturan.

## Referensi

- `docs/PRD.md` — FR-11, BR-009
- `docs/ERD.md` — 3.2 tasks
