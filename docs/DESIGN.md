# DESIGN — Panduan UI/UX

Status: draft
Versi: 1.0
Terakhir diperbarui: 2026-11-27
Terkait: [PRD](./PRD.md) · [TRD](./TRD.md) · [API](./API.md)

## 1. Prinsip

1. **Jelas sebelum cantik.** Informasi penting harus terbaca tanpa usaha.
2. **Konsisten.** Satu aksi, satu istilah, satu pola di seluruh aplikasi.
3. **Efisien.** Staf bekerja dengan data banyak; minimalkan klik dan scroll.
4. **Aman.** Aksi destruktif butuh konfirmasi dan alasan.
5. **Berbahasa Indonesia.** Seluruh teks yang dilihat user memakai Bahasa Indonesia.
6. **Aksesibel.** Kontras cukup, fokus terlihat, navigasi keyboard berfungsi.

## 2. Identitas visual

### 2.1 Warna

| Token | Nilai | Pemakaian |
| --- | --- | --- |
| `--background` | `#ffffff` | Latar utama |
| `--foreground` | `#171717` | Teks utama |
| `--muted` | `#f4f4f5` | Latar sekunder, tabel bergaris |
| `--border` | `#e4e4e7` | Garis dan pemisah |
| `--primary` | `#1d4ed8` | Aksi utama, tautan, fokus |
| `--success` | `#15803d` | Status selesai/disetujui |
| `--warning` | `#b45309` | Perlu perhatian, jatuh tempo dekat |
| `--danger` | `#b91c1c` | Error, hapus, terlambat |
| `--info` | `#0e7490` | Informasi netral |

Aturan:

- Jangan memakai warna sebagai satu-satunya penanda status; sertakan teks atau ikon.
- Teks di atas warna harus memenuhi kontras minimal 4.5:1.
- Mode gelap mengikuti preferensi sistem, tetapi bukan prioritas MVP.

### 2.2 Tipografi

| Peran | Ukuran | Ketebalan |
| --- | --- | --- |
| Judul halaman | 24 px | 600 |
| Judul bagian | 18 px | 600 |
| Teks isi | 14 px | 400 |
| Label form | 14 px | 500 |
| Teks bantuan | 12 px | 400 |
| Angka tabel | 14 px | 400, rata kanan |

Gunakan font sans bawaan proyek (Geist). Nominal uang memakai `font-variant-numeric: tabular-nums`.

### 2.3 Spasi dan bentuk

- Skala spasi: 4, 8, 12, 16, 24, 32, 48 px.
- Radius: 8 px untuk input/tombol, 12 px untuk kartu, 16 px untuk panel besar.
- Bayangan hanya untuk elemen mengambang (modal, dropdown), bukan kartu biasa.
- Lebar maksimum konten halaman: 1280 px.

## 3. Layout

### 3.1 Area internal

```text
┌──────────────┬─────────────────────────────────────────┐
│ Sidebar      │ Header: breadcrumb · pencarian · profil │
│ (240 px)     ├─────────────────────────────────────────┤
│              │                                         │
│ Navigasi     │ Konten halaman                          │
│              │                                         │
└──────────────┴─────────────────────────────────────────┘
```

- Sidebar dapat diciutkan menjadi ikon.
- Header menampilkan breadcrumb, pencarian global, notifikasi, dan menu profil.
- Pada layar < 1024 px, sidebar menjadi drawer.
- Aksi utama halaman ditempatkan di kanan atas, dekat judul.

### 3.2 Area portal klien

- Layout lebih sederhana: header + konten, tanpa sidebar internal.
- Hanya menu **Laporan** dan **Dokumen**.
- Nama klien dan perusahaan aktif selalu terlihat.
- Tidak ada elemen navigasi ke area internal.

## 4. Navigasi dan label

| Menu | Submenu | Rute |
| --- | --- | --- |
| Dasbor | — | `/dasbor` |
| Klien | Daftar klien, Perusahaan | `/klien` |
| Engagement | Daftar engagement | `/engagement` |
| Pembukuan | Jurnal, Buku besar, Neraca saldo, Laporan keuangan | `/pembukuan` |
| Pajak | Masa pajak, PPh, PPN, Rekonsiliasi fiskal | `/pajak` |
| Pelaporan | SPT, Rekap pajak, Status pelaporan | `/laporan` |
| Dokumen | Semua dokumen, Unggah | `/dokumen` |
| Kalender | Tugas, Jatuh tempo | `/kalender` |
| Pengaturan | Pengguna, Peran, Konfigurasi pajak | `/pengaturan` |

Kamus istilah:

| Istilah internal | Label UI |
| --- | --- |
| Client | Klien |
| Company | Perusahaan |
| Branch | Cabang |
| Engagement | Engagement |
| Journal entry | Jurnal |
| General ledger | Buku besar |
| Trial balance | Neraca saldo |
| Tax period | Masa pajak |
| Withholding document | Bukti potong |
| Tax invoice | Faktur pajak |
| Tax return | SPT |
| Fiscal reconciliation | Rekonsiliasi fiskal |
| Approval | Persetujuan |
| Review | Tinjauan |

Istilah yang sudah lazim di dunia pajak Indonesia (SPT, PPh, PPN, PKP, NPWP) tetap dipakai apa adanya.

## 5. Komponen

### 5.1 Tombol

| Varian | Pemakaian | Contoh teks |
| --- | --- | --- |
| Primer | Aksi utama halaman | Simpan, Posting jurnal |
| Sekunder | Aksi pendukung | Batal, Kembali |
| Bahaya | Aksi merusak | Hapus, Batalkan |
| Tautan | Navigasi ringan | Lihat detail |

Aturan:

- Satu aksi primer per area.
- Tombol memuat state `Memproses...` dan nonaktif saat submit.
- Ikon opsional; jangan mengganti teks dengan ikon saja tanpa `aria-label`.

### 5.2 Form

- Label di atas input, wajib ditandai `*`.
- Pesan error di bawah input, berwarna bahaya, menjelaskan perbaikan.
- Input nominal memakai pemisah ribuan saat tampil, tetapi mengirim nilai desimal.
- Input tanggal memakai format `DD/MM/YYYY` di UI dan `YYYY-MM-DD` di API.
- Dropdown dengan data banyak memakai pencarian.
- Form panjang dibagi menjadi beberapa bagian dengan judul jelas.

### 5.3 Tabel

- Header dapat diurutkan bila relevan.
- Kolom nominal rata kanan dan memakai format mata uang.
- Baris memiliki aksi di akhir kolom, bukan menu tersembunyi.
- Pagination menampilkan jumlah data dan pilihan ukuran halaman.
- Tabel kosong menampilkan pesan dan aksi untuk menambah data.

### 5.4 Badge status

| Status data | Label UI | Warna |
| --- | --- | --- |
| `draft` | Draf | netral |
| `submitted` | Diajukan | info |
| `reviewed` | Ditinjau | info |
| `approved` | Disetujui | sukses |
| `rejected` | Ditolak | bahaya |
| `revision_required` | Perlu revisi | peringatan |
| `submitted_to_djp` | Dikirim ke DJP | info |
| `accepted` | Diterima | sukses |
| `completed` | Selesai | sukses |
| `open` | Terbuka | netral |
| `closed` | Ditutup | netral |
| `overdue` | Terlambat | bahaya |
| `archived` | Diarsipkan | netral |

`Dikirim ke DJP` tidak sama dengan `Diterima`. Jangan menggabungkan keduanya.

### 5.5 Dialog dan notifikasi

- Dialog konfirmasi untuk aksi merusak, dengan nama data yang terdampak.
- Aksi posting/submission menampilkan ringkasan sebelum konfirmasi.
- Notifikasi sukses muncul di kanan atas dan hilang otomatis setelah 5 detik.
- Notifikasi error tetap terlihat sampai ditutup.

## 6. Pola halaman

### 6.1 Daftar

```text
Judul halaman                         [Aksi utama]
Filter: pencarian · periode · status
Tabel data
Pagination
```

### 6.2 Detail

```text
Breadcrumb
Judul + badge status + aksi
Ringkasan informasi (kartu)
Tab: Ringkasan · Baris · Dokumen · Riwayat
```

### 6.3 Form

- Satu kolom pada layar sempit, dua kolom pada layar lebar.
- Tombol **Simpan** dan **Batal** di akhir form.
- Perubahan yang belum disimpan memicu peringatan saat meninggalkan halaman.

### 6.4 Dasbor

- Kartu ringkasan: klien aktif, tugas jatuh tempo, SPT menunggu tinjauan, pekerjaan terlambat.
- Daftar pekerjaan terbaru dan deadline terdekat.
- Angka dapat diklik menuju daftar terfilter.

## 7. Format data

| Data | Format tampilan |
| --- | --- |
| Uang | `Rp1.250.000,00` |
| Angka | `1.250` |
| Persentase | `11%` |
| Tanggal | `27/11/2026` |
| Waktu | `27/11/2026 14:30` |
| NPWP | `00.000.000.0-000.000` |
| NIK | 16 digit tanpa pemisah |

Nilai mentah di API tetap memakai format ISO dan desimal bertitik.

## 8. State

| State | Tampilan |
| --- | --- |
| Memuat | Skeleton pada area konten, bukan spinner penuh halaman |
| Kosong | Ikon ringan + penjelasan + aksi utama |
| Error | Pesan jelas + tombol **Coba lagi** |
| Tanpa akses | Penjelasan bahwa user tidak memiliki akses + tombol kembali |
| Terlambat | Badge merah + tanggal jatuh tempo |

## 9. Aksesibilitas

- Semua aksi dapat diakses dengan keyboard.
- Fokus terlihat jelas (outline 2 px warna primer).
- Gunakan elemen semantik: `button`, `label`, `table`, `nav`.
- Gambar dan ikon bermakna memiliki teks alternatif.
- Jangan menyampaikan status hanya lewat warna.
- Target sentuh minimal 44 × 44 px.

## 10. Responsif

| Lebar | Perilaku |
| --- | --- |
| ≥ 1280 px | Sidebar tetap, konten maksimum 1280 px |
| 1024–1279 px | Sidebar dapat diciutkan |
| 768–1023 px | Sidebar drawer, tabel dapat digulir horizontal |
| < 768 px | Satu kolom, aksi utama menempel di bawah |

## 11. Portal klien

- Bahasa lebih sederhana dan minim istilah internal.
- Hanya menampilkan data yang sudah disetujui.
- Tombol unduh jelas dan menyebut jenis dokumen.
- Upload menampilkan jenis file yang diterima dan batas ukuran.
- Riwayat unggahan terlihat, termasuk status peninjauan.

## 12. Checklist UI sebelum selesai

- [ ] Semua teks berbahasa Indonesia.
- [ ] Tidak ada istilah berbeda untuk hal yang sama.
- [ ] Status memakai badge dan label yang sesuai.
- [ ] Nominal dan tanggal mengikuti format tampilan.
- [ ] Form memiliki validasi dan pesan error yang jelas.
- [ ] Empty, loading, dan error state tersedia.
- [ ] Dapat digunakan dengan keyboard.
- [ ] Tampil baik pada lebar 375 px, 768 px, dan 1280 px.
