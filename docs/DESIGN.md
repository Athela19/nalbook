# Standar Desain UI

Dokumen ini adalah acuan tampilan seluruh halaman nalbook. Halaman **Klien** (`app/(internal)/klien/`) menjadi implementasi acuan untuk halaman berbasis data. Setiap menu daftar data yang sudah memiliki CRUD wajib mengikuti pola di dokumen ini; halaman form, detail, dan dasbor memakai pola `PageShell`; menu yang belum memiliki CRUD tetap memakai pola halaman dalam pengembangan.

## Prinsip umum

1. **Tanpa card.** Tidak ada wadah berlatar dengan sudut membulat, bayangan, blur, atau gradasi. Pemisahan area hanya memakai garis 1px `border-zinc-200`. Pengecualian: kartu pemberitahuan fitur yang belum memiliki CRUD.
2. **Satu gutter.** Header, KPI, toolbar, sel tabel pertama/terakhir, dan footer memakai gutter horizontal `px-6`. Garis pemisah dan tabel berjalan dari tepi ke tepi.
3. **Warna hanya untuk makna.** Primary dipakai untuk aksi utama, fokus, tautan, dan penanda aktif. Netral zinc dipakai untuk teks, garis, dan latar. Tidak ada permukaan hitam untuk aksi utama dan tidak ada pil berwarna untuk kategori.
4. **Hierarki lewat tipografi.** Ukuran, bobot, dan jarak menentukan hierarki, bukan kotak atau latar.
5. **Angka konsisten.** Semua angka memakai `tabular-nums` dan format Indonesia (`3.842`), desimal dengan koma.
6. **Hemat dekorasi.** Tanpa gradasi, glassmorphism, ikon dekoratif tanpa fungsi, emoji, atau animasi berlebihan.

## Token desain

| Token | Nilai |
| --- | --- |
| Teks utama | `text-zinc-900` |
| Teks sekunder | `text-zinc-600` |
| Teks redup | `text-zinc-500` |
| Garis | `border-zinc-200` |
| Latar | `bg-white` |
| Warna primary | `#2563eb` (`bg-primary`, `text-primary`) |
| Primary hover | `#1d4ed8` (`hover:bg-primary-hover`) |
| Primary lembut | `#eff6ff` (`bg-primary-soft`) |
| Tombol utama | `bg-primary text-white hover:bg-primary-hover` |
| Fokus | outline 2px `outline-primary` |
| Tautan/aksi aktif | `text-primary` |
| Status aktif | titik `bg-emerald-600` |
| Status nonaktif/arsip | titik `bg-zinc-400` |
| Status perawatan | titik `bg-amber-500` |
| Judul halaman | `text-xl font-semibold` (20px) |
| Label/metadata | `text-xs` (12px) |
| Isi tabel | `text-[13px]` |
| Radius kontrol | `rounded-md` |
| Radius tabel/blok | 0 |

Fokus wajib terlihat pada semua kontrol interaktif:

```tsx
focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary
```

## Pola halaman berbasis data

Urutan blok dari atas ke bawah: header, strip KPI, toolbar, tabel, footer paginasi. Halaman memakai `flex h-full flex-col`; hanya badan tabel yang menggulir (`flex-1 overflow-auto`), header dan footer tetap terlihat. Pola ini wajib dipakai Klien, Pengguna, Peran & Izin, dan setiap daftar data berikutnya.

### Header halaman

- Judul `text-xl font-semibold` dan satu baris deskripsi `text-sm text-zinc-600` di sisi kiri.
- Sisi kanan: teks kecil "Diperbarui …" bila halaman punya waktu sinkron, tombol ikon muat ulang bila data dapat dimuat ulang, dan satu tombol utama (`bg-primary`).
- Judul dan tombol berada pada satu baris yang sejajar secara vertikal (`justify-between items-center`); pada layar sempit keduanya membungkus ke baris berikutnya.
- Border bawah 1px.

### Strip KPI

- Empat kolom dengan pemisah 1px, tinggi sel 64px, tanpa kotak.
- Label sentence case kecil (`text-xs text-zinc-500`), angka `text-2xl font-semibold tabular-nums`.
- Delta hanya bila ada data pembanding: teks kecil dengan panah, hijau untuk naik dan merah untuk turun; bukan pil.
- Setiap KPI dapat diklik untuk menerapkan filter terkait dan memakai `aria-pressed` serta latar `bg-primary-soft` dengan garis bawah primary 2px sebagai penanda aktif.
- Di layar sempit menjadi 2x2.

### Toolbar

- Kiri: pencarian dengan ikon, hint kbd `/`, dan label aksesibel; filter berbentuk popover; tombol **Reset filter** hanya muncul saat ada filter aktif.
- Setiap filter menampilkan jumlah pilihan aktif di label, misalnya `Status 1`.
- Kanan: pengaturan kolom dan toggle kepadatan `Rapat`/`Lega`.
- Border bawah 1px.

### Tabel

- Lebar penuh, tanpa bingkai dan tanpa sudut membulat, garis horizontal 1px antarbaris, tanpa zebra.
- Header dan footer tetap; kolom identitas menggulir secara horizontal dengan posisi sticky di kiri, kolom aksi sticky di kanan.
- Tinggi baris 40px (Rapat, default) atau 48px (Lega).
- Kolom identitas memakai `font-mono` dan tombol salin saat hover/fokus.
- Nama tampil sebagai teks biasa tanpa avatar. Kategori tidak memakai pil.
- Angka rata kanan dan `tabular-nums`. Nilai dan satuan adalah field terpisah agar pengurutan benar.
- Status selalu berupa titik kecil + teks.
- Sorting hanya pada kolom yang masuk akal; ikon muncul saat hover atau saat kolom aktif; gunakan `aria-sort`.
- Klik baris membuka detail. Aksi ubah dan menu titik tiga (lihat, ubah, aksi lanjutan) muncul saat hover/fokus dan selalu tampil di layar sentuh.
- Baris hover `bg-zinc-50`; baris terpilih `bg-primary-soft` dengan garis primary 2px di kiri.

### Footer paginasi

- Kiri: rentang `1–25 dari 3.842`, pemilih baris per halaman (25/50/100).
- Kanan: tombol sebelumnya/berikutnya dan nomor halaman ringkas dengan elipsis.
- Tombol berbentuk kotak kecil `rounded-md`; border atas 1px.

## State wajib

- **Loading**: skeleton baris di dalam tabel, bukan spinner satu halaman.
- **Empty**: pesan singkat; jika disebabkan filter, sertakan tombol **Reset filter**.
- **Error**: tampilkan toast dan pertahankan data yang sudah tampil. Tidak ada pesan error di dalam tabel atau form.
- **Fokus**: outline 2px primary pada semua kontrol interaktif.

## Aksesibilitas

- Gunakan `table`, `thead`, `tbody`, `th scope`, dan `aria-sort`.
- Semua kontrol punya label; tombol ikon memakai `aria-label`.
- Baris dapat dioperasikan dengan keyboard (`Enter` membuka detail).
- Kontras minimal WCAG AA. Teks redup tidak dipakai untuk informasi penting.
- Dialog memakai `role="dialog"`, `aria-modal`, label judul, dan dapat ditutup dengan `Escape`.

## Responsif

- Kolom non-esensial disembunyikan pada layar sempit dan dapat diatur lewat pengaturan kolom.
- Strip KPI menjadi 2x2; toolbar membungkus ke baris berikutnya.
- Tabel tetap dapat digulir horizontal tanpa merusak kolom sticky.

## State di URL

Filter, pencarian, sorting, halaman, ukuran halaman, kepadatan, dan kolom tersembunyi disimpan di URL search params agar dapat dibagikan dan bertahan saat refresh. Nilai default tidak perlu ditulis ke URL.

## Pola halaman detail, form, dan dasbor

Halaman yang bukan daftar data tetap memakai header, gutter, dan garis yang sama. Gunakan `PageShell` dari `components/data/page-shell.tsx`.

- `PageShell` menampilkan `DataPageHeader` di atas dan area konten yang menggulir sendiri.
- Konten memakai gutter `px-6 py-6`; lebar isi dibatasi `max-w-2xl` untuk form, `max-w-3xl` untuk pengaturan akun, dan `max-w-5xl` untuk ringkasan.
- Halaman turunan menampilkan tautan kembali di header melalui properti `back`, bukan tombol terpisah di dalam konten.
- Bagian konten dipisahkan dengan `border-b border-zinc-200` dan jarak vertikal, bukan `Card`, bayangan, atau latar berwarna.
- Form hanya memuat label, input, hint, dan aksi. Pesan validasi, error, dan sukses tetap lewat toast.
- Halaman detail menampilkan data sebagai pasangan label dan nilai. Tidak memakai avatar, pil kategori, atau kartu ringkasan.
- Dasbor hanya menampilkan informasi yang benar-benar tersedia. Jangan membuat angka KPI palsu atau kartu dekoratif.

## Komponen dasar bersama

Semua halaman memakai komponen yang sama agar tampilan konsisten.

| Komponen | Path | Kegunaan |
| --- | --- | --- |
| `Card` | `components/ui/card.tsx` | Wadah konten. Tidak dipakai pada menu internal. |
| `Input` | `components/ui/input.tsx` | Label, input, dan hint |
| `Select` | `components/ui/select.tsx` | Label, dropdown pilihan, dan hint |
| `Textarea` | `components/ui/textarea.tsx` | Label, area teks, dan hint |
| `Checkbox` | `components/ui/checkbox.tsx` | Kotak centang dengan warna primary |
| `SearchField` | `components/ui/search-field.tsx` | Pencarian toolbar dengan debounce dan shortcut `/` |
| `IconButton` | `components/ui/icon-button.tsx` | Tombol ikon dengan `aria-label` wajib |
| `CopyButton` | `components/ui/copy-button.tsx` | Tombol salin nilai singkat dengan umpan balik centang |
| `Modal` | `components/ui/modal.tsx` | Dialog form/detail tanpa bayangan dan tanpa sudut besar |
| `Button` | `components/ui/button.tsx` | Aksi utama (`primary`), sekunder (`secondary`), dan tanpa latar (`ghost`) |
| `Alert` | `components/ui/alert.tsx` | Pesan error, sukses, informasi, dan toast kanan bawah |
| `AppShell` | `components/layout/appshell.tsx` | Kerangka aplikasi utama area internal |
| `Navbar` | `components/layout/navbar.tsx` | Bilah navigasi atas dengan profil dan aksi keluar |
| `Sidebar` | `components/layout/sidebar.tsx` | Bilah navigasi samping kiri |

Aturan: jangan menulis ulang kelas Tailwind untuk card, input, select, textarea, checkbox, pencarian, modal, tombol, atau alert di halaman. Tambahkan varian di komponen bila dibutuhkan.

### Kit halaman berbasis data

Header, KPI, toolbar, tabel, paginasi, dan aksinya juga wajib memakai komponen bersama di `components/data/` agar menu lain dapat memakai pola yang sama tanpa menulis ulang.

| Komponen | Path | Kegunaan |
| --- | --- | --- |
| `DataPageHeader` | `components/data/page-header.tsx` | Judul, deskripsi, waktu sinkron, muat ulang, aksi utama, dan tautan kembali |
| `KpiStrip` | `components/data/kpi-strip.tsx` | Strip KPI yang dapat diklik sebagai filter |
| `DataToolbar` | `components/data/data-toolbar.tsx` | Slot pencarian, filter, reset, dan aksi tampilan |
| `FilterPopover` | `components/data/filter-popover.tsx` | Filter dengan beberapa pilihan centang |
| `ColumnSettings` | `components/data/column-settings.tsx` | Pengaturan kolom yang tampil |
| `DensityToggle` | `components/data/density-toggle.tsx` | Pilihan kepadatan `Rapat`/`Lega` |
| `DataTable` | `components/data/data-table.tsx` | Tabel data generik dengan sorting, sticky, skeleton, dan aksi baris |
| `DataPagination` | `components/data/data-pagination.tsx` | Rentang, ukuran halaman, dan navigasi halaman |
| `EmptyState` | `components/data/empty-state.tsx` | Pesan kosong dengan aksi opsional |
| `StatusDot` | `components/data/status-dot.tsx` | Titik status + teks |
| `RowActions` | `components/data/row-actions.tsx` | Menu aksi baris yang dapat dipakai ulang |
| `PageShell` | `components/data/page-shell.tsx` | Header dan area konten untuk halaman form, detail, dan dasbor |

Komponen khusus halaman hanya boleh berisi definisi kolom, pemetaan label, dan penyusunan data. Tampilan dasar tetap berasal dari kit bersama. `SearchInput` yang lama sudah dihapus; gunakan `SearchField` untuk pencarian toolbar.


## Halaman fitur dalam pengembangan

Menu yang belum memiliki CRUD menampilkan satu kartu pemberitahuan, bukan halaman kosong atau 404.

- Kartu berada di tengah area konten, lebar maksimal `max-w-md`, memakai `rounded-md border border-zinc-200 bg-white` tanpa bayangan.
- Isi: ikon menu di dalam kotak `bg-primary-soft text-primary`, judul halaman, deskripsi singkat, dan label **Dalam pengembangan**.
- Tidak ada aksi tambahan di dalam kartu. Setelah CRUD tersedia, halaman diganti dengan pola halaman berbasis data.
- Saat ini berlaku untuk menu Perusahaan, Engagement, Pembukuan, Pajak, Laporan, Dokumen, dan Pengaturan. Profil sudah memiliki halaman sehingga tidak memakai pola ini.

## Kepatuhan menu yang sudah ada

| Menu | Pola wajib |
| --- | --- |
| Dasbor | `PageShell` dan ringkasan akun tanpa kartu |
| Klien | Halaman berbasis data, acuan implementasi |
| Pengguna | Halaman berbasis data dengan KPI, pencarian, filter status, tabel, dan paginasi |
| Peran & Izin | Halaman berbasis data dengan KPI, pencarian, filter pemakaian, tabel, dan paginasi |
| Profil | `PageShell` dengan bagian terpisah garis, tanpa kartu |
| Ubah kata sandi, Siapkan MFA | `PageShell` dan form tanpa kartu |
| Perusahaan, Engagement, Pembukuan, Pajak, Laporan, Dokumen, Pengaturan | Halaman dalam pengembangan |

## Notifikasi (toast)

Semua respons aksi UI (error, sukses, dan informasi) tampil sebagai toast di kanan bawah memakai `Alert` dari `components/ui/alert.tsx`.

- Tidak boleh ada pesan error, sukses, atau informasi di dalam form, tabel, maupun area halaman. Semua pesan respons wajib lewat toast.
- Validasi isian juga dikirim sebagai toast; komponen input hanya menampilkan label dan hint.
- Posisi tetap di kanan bawah, lebar maksimal 24rem, dan menumpuk ke atas bila ada beberapa pesan.
- Setiap toast dilengkapi ikon, judul sesuai jenis, dan tombol tutup.
- Durasi 6 detik dan dapat ditutup manual.
- Warna: error merah, sukses hijau, informasi primary.
- Form memakai `noValidate` agar pesan validasi tampil konsisten dari server.

## Halaman tidak ditemukan (404)

Halaman 404 memakai `app/not-found.tsx` dan tampil untuk alamat yang tidak cocok dengan rute mana pun.

- Latar `bg-zinc-50`, konten terpusat langsung di halaman tanpa `Card`, lebar maksimal `max-w-md`.
- Menampilkan logo nalbook, kode `404`, ikon, judul "Halaman tidak ditemukan", dan penjelasan singkat.
- Aksi utama berupa tautan "Kembali ke beranda" menuju `/`.
- Teks bantuan mengarahkan user menghubungi admin melalui tautan WhatsApp (`NEXT_PUBLIC_WHATSAPP_NUMBER`) bila masih terkendala.

## Referensi

- Loading: https://www.w3.org/TR/spinners/
- Empty state: https://www.uidesign.cc/empty-state-pattern/
- Error handling: https://www.uidesign.cc/error-handling-pattern/
