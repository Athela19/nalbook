# DESIGN — Standar UI Halaman Daftar (List Page)

Status: **aktif** · Terakhir diperbarui: 22 Desember 2026
Acuan terapan: halaman COA (`app/(protected)/coa/CoaList.tsx`) dan Tarif Pajak
(`app/(protected)/tarif/TarifList.tsx`). Dokumen ini adalah standar UI untuk
semua halaman daftar master (Klien, COA, Tarif, dan halaman daftar berikutnya).
Keputusan produk tetap di `docs/PRD.md`; dokumen ini hanya menjelaskan pola
antarmuka visual dan interaksinya.

## 1. Prinsip

Satu pola daftar dipakai di semua halaman master agar pengguna tidak belajar
ulang di tiap menu:

1. Judul halaman (`h1`) + satu toolbar + satu `DataGrid` + modal.
2. Semua penyaringan, pengurutan, dan pemotongan halaman (pagination)
   dilakukan **di server** lewat query parameter — klien hanya memegang
   state UI (`page`, `sort`, filter, teks cari).
3. Semua pesan (sukses/gagal/validasi) diambil dari `src/lib/messages.ts`;
   tidak ada teks pesan yang ditulis langsung di komponen/route.
4. Tanpa komentar dalam kode; nama komponen/field yang jelas.

## 2. Anatomi halaman daftar

| Bagian | Isi | Komponen |
| --- | --- | --- |
| Judul | Nama entitas, mis. "COA", "Tarif Pajak" | `h1` `text-2xl font-semibold text-primary` |
| Toolbar | Search → filter klien → Filter → Import/Export → Kolom → Tambah | `div` bordered `bg-inverse p-3`, `lg:flex-row lg:items-end` |
| Tabel | Header sticky, sort, baris, kolom aksi titik tiga | `src/components/ui/DataGrid.tsx` |
| Footer tabel | Pagination (bawah `DataGrid`) | `footer` prop `DataGrid` |
| Modal | Tambah / Edit / Hapus / Import / Export | `Modal`, `ImportModal`, `ExportModal` |

Struktur file per halaman daftar (pola COA & Tarif):

- `app/(protected)/<menu>/page.tsx` — Server Component: `requireUser()`,
  `export const instant = false`, me-render `<XList />` di dalam `<main>`.
- `app/(protected)/<menu>/<X>List.tsx` — Client Component berisi seluruh
  state daftar (toolbar, grid, modal).

## 3. Toolbar standar (urutan tetap)

Toolbar adalah satu baris wrap berisi urutan elemen berikut — urutan dan
kelasnya disamakan di semua halaman daftar:

1. **Search** — `TextField` (`label="Cari"`, `hideLabel`, placeholder `Cari…`)
   dalam wadah `min-w-56 flex-1`. Ketikan di-debounce 400 ms lalu dikirim
   sebagai parameter `q`; mengubah teks mengembalikan ke **halaman 1**.
   Pencarian dilakukan server (`ilike` ke kolom terpilih, dengan
   escaping `%`/`_`/`\`).
2. **Filter klien** — `SelectDropdown` selebar `w-72`, `hideLabel`.
   Opsi pertama selalu **"Semua klien"** (nilai kosong = semua klien,
   *bukan* dibatasi satu cakupan), disusul opsi **"Global"** bila entitas
   memiliki baris global (`klien_id` null — hanya tarif), lalu klien aktif
   terurut nama. Perubahan filter mengembalikan ke halaman 1.
   Semua opsi klien dimuat terpaginasi dari `GET /api/klien`
   (`sort=nama`, `pageSize=50`, loop sampai halaman terakhir).
3. **Filter** — tombol `secondary` berikon `FiFilter` + badge jumlah filter
   aktif. Isinya panel dropdown checkbox per kelompok filter
   (COA: Tipe + Status; Tarif: Jenis), item terpilih berwarna
   `bg-primary/10`. Panel tertutup saat klik di luar (ref `filterRef`).
   Nilai terpilih dikirim sebagai satu parameter CSV (`tipe=a,b&jenis=x`)
   dan divalidasi whitelist di route. Mengubah filter → halaman 1.
4. **Import** — tombol `secondary` `FiUpload`. Membuka `ImportModal`
   shared (`src/components/ui/ImportModal.tsx`): pilih format + unduh
   template → unggah → preview → kirim per chunk (20/200/2000 dinamis)
   → commit; gagal di tengah = rollback otomatis via flag `batch_impor_id`
   di tabel target (modul 11, `docs/feat/11-impor-modal-shared.md`).
   Definisi per jenis ada di `IMPORT_DEFINITIONS` (`src/lib/impor.ts`):
   kolom + label header (wajib ditandai `*`), tipe sel
   (`teks`/`angka`/`tanggal`/`kode`), dan `butuhKlien`
   (bila `true`, konteks klien wajib dipilih dari filter klien;
   bila `false`, konteks mengikuti filter: klien terpilih, atau global
   bila filter "Semua klien"/"Global").
5. **Export** — tombol `secondary` `FiDownload`. Klik langsung membuka
   `ExportModal` berisi progress bar; data diambil per chunk dinamis dari
   endpoint list yang sama dengan parameter filter/sort aktif, tetapi
   **hanya kolom tampil** (hasil pemilih Kolom, tanpa kolom Aksi).
   Hasil akhir CSV kolom terfilter (`docs/feat/11-ekspor-modal-progress.md`).
6. **Kolom** — tombol `secondary` `FiColumns` + `FiChevronDown`. Panel
   dropdown checkbox untuk menyembunyikan/menampilkan kolom
   (`toggleable`); kolom pertama dan kolom Aksi selalu tetap tampil.
   Panel tertutup saat klik di luar (ref `colRef`).
7. **Tambah** — tombol primer `FiPlus` teks "Tambah <entitas>", `lg:ml-auto`
   (selalu di ujung kanan toolbar).

## 4. DataGrid standar

`src/components/ui/DataGrid.tsx` dipakai apa adanya — tidak ada tabel HTML
bebas di halaman daftar.

- Kolom didefinisikan sebagai `DataGridColumn { label, sortKey? }`
  (di halaman: `ALL_COLUMNS` + kunci kolom `key` + `toggleable`).
- **Sort:** kolom dengan `sortKey` dapat diklik; klik pertama `asc`,
  klik berikutnya membalik `dir`. Mengubah sort → halaman 1.
  Kunci sort divalidasi whitelist di route (`?sort=&dir=`).
- Baris memakai `gridRowClass`, sel memakai `gridCellClass`; kolom pertama
  ditampilkan `font-medium`; kolom terakhir **Aksi** berisi
  `ActionMenu` (titik tiga): **Edit** dan **Hapus**.
- Keadaan memuat: wadah grid diberi `opacity-60` saat `loading`.
- **Footer pagination** (prop `footer`), urutannya tetap:
  pemilih "Baris per halaman" (10/25/50) → tombol halaman pertama
  (`FiChevronsLeft`) → sebelumnya (`FiChevronLeft`) → teks
  "Halaman x dari y" → berikutnya (`FiChevronRight`) → terakhir
  (`FiChevronsRight`) → muat ulang (`FiRefreshCw`, memuat ulang halaman 1
  + refresh data) → teks "Menampilkan a–b dari total data" di kanan.
  Tombol dinonaktifkan sesuai posisi halaman.

## 5. Pola data (server)

Mengikuti `listAkunFiltered` (`src/server/akun/service.ts`) dan
`listTarifFiltered` (`src/server/tarif/service.ts`):

- Route list: `GET /api/<entitas>` menerima `q`, filter CSV (whitelist),
  `klienId` (`""` = semua, `"global"`, atau uuid), `sort`, `dir`,
  `page`, `pageSize` (1–2000, default 10). Respons:
  `{ rows, total, page, pageSize, totalPages }` (`apiOk`).
- Service list: satu query `count(*)::int` + satu query halaman dengan
  `limit`/`offset`; halaman dijepit ke `totalPages`; urutan sekunder selalu
  deterministik (kolom kunci entitas).
- Baris daftar menyertakan nama relasi untuk tampilan
  (mis. `klienNama`; `null` pada tarif ditampilkan **"Global"**).
- Fetch di klien memakai `AbortController`; kegagalan jaringan menampilkan
  `MESSAGES.COMMON_NETWORK_ERROR` tanpa teks baru.

## 6. Modal

- **Tambah/Edit:** `Modal` + `Form` (`onSubmit`), field memakai
  `TextField`/`TextAreaField`/`SelectDropdown`/`DateField`.
  Cakupan (global/klien) hanya dipilih saat **Tambah**; saat Edit cakupan
  tidak diubah. Error submit → `FormMessage` dari `data.message` API.
- **Hapus:** `Modal` konfirmasi satu baris ("Hapus <entitas> <label>?")
  + tombol Batal/Hapus; kegagalan menampilkan pesan API.
- **Import/Export:** modal shared di atas (tidak ada modal impor/ekspor
  khusus per halaman).

## 7. Penerapan pada halaman yang ada

| Elemen | COA (`/coa`) | Tarif Pajak (`/tarif`) |
| --- | --- | --- |
| Search | `q` → `kode`/`nama` | `q` → `jenis`/`klien.nama` |
| Filter klien | Semua klien / klien… | Semua klien / Global / klien… |
| Filter | Tipe, Status | Jenis |
| Sort | kode (default), nama, klien, tipe, saldoNormal, status | jenis (default), klien, tarifPersen, berlakuDari, berlakuSampai |
| Kolom toggle | Nama, Klien, Tipe, Saldo Normal, Induk, Status | Klien, Tarif, Berlaku Dari/Sampai |
| Import | definisi `akun` (`butuhKlien`) | definisi `tarif` (konteks filter/global) |
| Export | `coa.csv` | `tarif-pajak.csv` |
| Tambah | "Tambah akun" | "Tambah tarif" |

Klien (`/klien`) memakai pola toolbar/grid/footer yang sama dengan
penyesuaian kolomnya sendiri.

Baris Laporan (`/baris-laporan`, 22 Des 2026) memakai standar yang sama
(search, "Semua klien", Filter Jenis, Export, Kolom, Tambah, pagination)
dengan pengecualian: **tanpa tombol Import** karena belum ada definisi
impor untuk baris laporan (salin template dilakukan dari form COA).

Pemuatan opsi klien untuk filter di semua halaman memakai satu helper
`ambilOpsiKlien()` (`src/lib/opsi-klien.ts`) — jangan duplikasi loop
paginasi `GET /api/klien` di komponen.

## 8. Checklist halaman daftar baru

1. `page.tsx` server + `<X>List.tsx` client; judul sesuai entitas.
2. Toolbar urut: Search → filter klien → Filter → Import → Export → Kolom → Tambah.
3. `DataGrid` dengan `ALL_COLUMNS` (`sortKey` + `toggleable`), kolom Aksi terakhir.
4. Footer pagination lengkap (baris/halaman, pertama/sebelumnya/berikutnya/terakhir/muat ulang, teks rentang).
5. Endpoint list `GET /api/<entitas>` pola akun/tarif + service `listXFiltered`.
6. Definisi impor di `IMPORT_DEFINITIONS` (bila ada impor) + kolom `batch_impor_id` di tabel target.
7. Semua pesan dari `src/lib/messages.ts`; tanpa komentar kode.
8. Verifikasi: `npm run test`, `npm run lint`, `npm run build`; catat di `docs/feat/`.
