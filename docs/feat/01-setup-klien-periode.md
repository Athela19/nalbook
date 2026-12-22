# 01 — Setup Klien & Periode Buku (Langkah 1–2 Modul 01)

Tanggal selesai: 19 Desember 2026 · Rencana: `docs/plans/01-setup-klien-coa.md` (cakupan 1–2 sebagian) · Planning: `C:\Users\Muhamad Syarif\.opencode\plan\modul-01-setup-klien-coa.md`

## Tujuan dan deskripsi fitur

Langkah 1–2 dari sisa modul 01: membuat skema database fondasi multi-klien
dan halaman minimal untuk mengelola klien serta periode bukunya, sebagai
prasyarat COA (langkah 3), saldo awal (langkah 4), template, pemetaan,
tarif, dan impor (langkah 5–6).

## Fungsionalitas yang ditambahkan

- Enam tabel baru dibuat lewat migration `0001`: `klien`, `periode_buku`,
  `baris_laporan`, `akun`, `tarif_pajak`, `saldo_awal_akun`. Tabel
  `akun`/`baris_laporan`/`tarif_pajak`/`saldo_awal_akun` sudah ada secara
  skema tetapi UI/service-nya belum dibuat.
- Navigasi aplikasi hanya sidebar (tanpa header atas): tautan Beranda dan
  Klien dengan state aktif, identitas pengguna, dan tombol keluar di bawah.
  Sidebar menjadi ikon saja pada layar kecil.
- Halaman `/klien`: satu header judul tanpa deskripsi, **datagrid** klien
  (Nama, Jenis WP, NPWP, Bentuk Usaha, Industri, Status) dengan action
  titik tiga per baris (Detail), dan tombol **Tambah klien** yang membuka
  form dalam **modal**.
- Halaman `/klien/[id]`: detail klien, datagrid periode buku, dan form
  tambah periode (nama, tanggal mulai/akhir; akhir harus ≥ mulai).
- ID klien tidak valid/tidak ditemukan mengarahkan kembali ke `/klien`.
- Semua halaman terproteksi; setiap CRUD klien/periode selalu melalui
  API route yang memverifikasi sesi. Pencarian memakai debounce 400ms
  lalu memanggil API — filtering, sortir, dan pagination dieksekusi di
  server; frontend hanya menangani UI.

## Alur kerja fitur

1. Pengguna login → halaman terproteksi tampil dengan sidebar di kiri.
2. Buka `/klien` → daftar dimuat dari API → klik “Tambah klien” → modal
   form terbuka → isi form → valid (`POST /api/klien`) → modal tertutup
   dan daftar dimuat ulang dari API.
3. Di modal detail klien (dimuat dari API) → isi form “Tambah periode” →
   valid (`POST /api/klien/[id]/periode`) → modal detail dimuat ulang
   dengan periode baru terdaftar (status awal `draft`). Edit dan hapus
   klien juga melalui modal di halaman utama yang sama.
4. Input tidak valid atau melanggar constraint (mis. NPWP duplikat) →
   pesan generik dari `src/lib/messages.ts` tampil di bawah tombol form.

## Perubahan teknis

- `src/server/db/schema.ts`: enam tabel baru dengan check constraint,
  unique index, index, FK cascade/set-null, dan kolom audit
  `created_by`/`updated_by` ke `users`. Tanpa tabel `organisasi` pada
  fase ini (keputusan skema yang disetujui pemilik).
- `src/server/klien/validation.ts` — skema Zod klien & periode (tanpa
  literal pesan; pesan kegagalan generik dari `messages.ts`).
- `src/server/klien/service.ts` — `listKlienFiltered` (pencarian,
  filter, sortir, pagination di server), `getKlienById`, `createKlien`,
  `listPeriode`, `createPeriode`, guard format UUID.
- Route API CRUD (selalu verifikasi sesi): `GET|POST /api/klien`,
  `GET /api/klien/[id]`, `POST /api/klien/[id]/periode`. Pencarian
  client ter-debounce 400ms lalu memanggil API; frontend hanya UI.
- `src/server/auth/session.ts` — `requireUser()` ditambahkan kembali
  karena kini dipakai halaman dan action.
- `src/lib/messages.ts` — kunci baru `KLIEN_INVALID_DATA`,
  `PERIODE_INVALID_DATA`. File ini hanya untuk **pesan response API**
  (termasuk fallback client); teks UI statis tetap berada di komponen.
- Komponen bersama di `src/components/ui/`: `Button` (hanya varian
  `primary` dan `secondary`, loading morph lingkaran), `Form`, `TextField`,
  `SelectField`, `TextAreaField`, `PasswordField` (toggle ikon mata),
  `FormMessage`, `Modal`, `DataGrid`, dan `ActionMenu` (titik tiga).
  Semua komponen client berada di folder ini; tidak ada komponen khusus
  per fitur — form login dirangkai di `app/login/page.tsx` dari `Form`
  bersama, logout dirangkai di sidebar dari `Button` bersama, dan form
  klien/periode dirangkai di tempat pemakaiannya.
- `src/components/ui/AppSidebar.tsx` dan `app/(protected)/layout.tsx`:
  halaman terproteksi (beranda, klien) berada dalam route group
  `(protected)` dengan sidebar sebagai satu-satunya navigasi.
- Route detail klien tidak ditemukan memakai redirect ke `/klien`
  (bukan `notFound()`) karena status HTTP tidak dapat diubah setelah
  shell Partial Prerender terkirim pada Cache Components Next.js 16.

## Endpoint atau API yang terlibat

Semua CRUD melalui API route dengan envelope yang sama
(`{ok, data}` / `{ok:false, code, message}`), dan selalu memverifikasi sesi:

| Endpoint | Input | Hasil |
| --- | --- | --- |
| `GET /api/klien?q=&jenis=&status=&sort=&dir=&page=&pageSize=` | query pencarian/filter/sortir/pagination (dieksekusi server) | `{rows, total, page, pageSize, totalPages}` |
| `POST /api/klien` | JSON `{nama, npwp?, jenisWp, bentukUsaha?, industri?, alamat?}` | 201 `{klien}` atau 400 generik |
| `GET /api/klien/[id]` | — | `{klien, periods}` atau 404 |
| `PUT /api/klien/[id]` | JSON data klien lengkap | `{klien}` atau 400/404 generik |
| `DELETE /api/klien/[id]` | — | `{deleted:true}` (periode ikut cascade) atau 404 |
| `POST /api/klien/[id]/periode` | JSON `{nama, tanggalMulai, tanggalAkhir}` | 201 `{periode}` atau 400/404 generik |

## Perubahan database

- Migration `drizzle/0001_low_dark_phoenix.sql` **dibuat dan diterapkan
  setelah persetujuan skema eksplisit pemilik** (“setuju skema, kerjakan
  langkah 1 dan dua”), sesuai AGENTS.md Rule 7.
- Isi migration: CREATE TABLE untuk enam tabel di atas beserta check
  constraint, unique index (`akun(klien_id,kode)`,
  `baris_laporan(klien_id,jenis,kode)`, `klien(npwp)`,
  `periode_buku(klien_id,tanggal_mulai)`), index, dan FK
  (cascade untuk anak klien/periode/akun; set-null untuk induk dan baris
  laporan). Tabel `users` tidak diubah.
- Tidak ada perubahan data selain baris uji verifikasi yang dihapus
  kembali (cascade) setelah pengujian.

## Pembaruan UI aplikasi (sidebar, datagrid, modal)

- Navigasi hanya sidebar (tanpa header atas): logo “nalbook” di tengah
  atas dengan ukuran lebih besar, semua menu roadmap tampil dengan icon
  (Beranda, Klien, Buku Kas & Bank, Penjualan & Pembelian, Neraca Lajur &
  Penyesuaian, Aset Tetap, Pajak Bulanan, Laporan Keuangan, SPT Tahunan,
  Penyelesaian Layanan, Tax Planning, Impor & Ekspor, Review & Audit),
  identitas pengguna dan tombol keluar di bawah. Menu yang modulnya
  belum dibuat membuka route placeholder berisi kartu “Fitur ini sedang
  dalam proses development”.
- Komponen UI bersama dipakai di semua form dan halaman:
  `src/components/ui/` berisi `Button` (termasuk animasi loading), field
  teks/select/textarea, `PasswordField`, `FormMessage`, `Modal`,
  `DataGrid`, dan `ActionMenu`.
- Field wajib bertanda `*`; field opsional hanya label polos tanpa teks
  tambahan. Semua select memakai `SelectField` bersama dengan chevron
  kustom di dalam padding kanan.
- Halaman klien: header judul tanpa deskripsi, toolbar pencarian
  “Cari…” + dropdown Filter (checkbox jenis/status, pola sama dengan
  dropdown Kolom) + tombol tambah/import/export + dropdown Kolom
  (tampil/sembunyi kolom), datagrid mengisi sisa viewport (margin sama
  kiri/kanan/bawah, pojok kotak) bergaya admin klasik dari referensi
  desain pemilik: band judul “Data Klien”, header terang sticky dengan
  indikator sortir, area tabel fixed setinggi header + 10 baris @44px
  (baris data tidak meregang mengisi tabel), action titik tiga per baris
  (Detail, Edit, Hapus), footer pagination ala referensi (pemilih
  10/25/50 baris, halaman pertama/sebelumnya/berikutnya/terakhir, muat
  ulang, dan teks “Menampilkan X–Y dari Z data”), dan form tambah klien
  dalam modal. Semua modal bergaya panel dropdown filter (kotak,
  border, shadow, padding atas) dengan select box untuk sort dan input
  pilihan lain; detail/edit/hapus/import/export klien adalah modal di
  halaman utama, bukan page terpisah — export langsung terunduh tanpa
  modal dan tombol Tambah berada di ujung kanan toolbar. Tabel tetap
  ditampilkan saat data kosong; panel Filter ber-padding atas sedangkan
  panel Kolom tanpa padding atas-bawah; tombol ikon pagination dibuat
  rapat tanpa border. Tanda `*` merah hanya pada field data wajib
  (login tanpa tanda).

## Cara menggunakan atau menguji fitur

```powershell
npm run db:migrate   # sudah diterapkan; aman dijalankan ulang (no-op)
npm run dev          # login, buka /klien, tambah klien (modal), tambah periode
npm test             # unit validasi klien/periode + test auth lama
npm run lint
npm run build
```

## Hasil verifikasi (19 Desember 2026)

- `npm run db:generate` dan `npm run db:migrate` — sukses (6 tabel baru;
  SQL migration diperiksa: tanpa perubahan pada `users`).
- `npm test` — 9/9 lulus (4 test baru skema klien/periode + 5 test auth).
- `npm run lint` dan `npm run build` — hijau; route `/klien` dan
  `/klien/[id]` terdaftar.
- Uji runtime server produksi dengan data uji sementara (dihapus kembali
  setelah uji, cascade ke periode): insert klien+periode terverifikasi,
  `/klien` tanpa sesi redirect ke login, daftar tampil berisi klien uji,
  detail menampilkan periode, ID tidak valid dan detail pasca-hapus
  mengarahkan ke `/klien` — 8/8 lulus.
- Submit form lewat browser belum diuji otomatis (Server Actions tidak
  dapat dipanggil lewat fetch biasa); jalurnya sama dengan pola insert
  yang terverifikasi di atas dan validasinya ter-cover unit test.
- Penataan ulang UI (sidebar saja, datagrid titik tiga, modal tambah,
  komponen bersama dari pola login) diverifikasi ulang dengan lint,
  test, build, dan cek runtime halaman login serta alur klien.

## Langkah 3 — CRUD akun COA manual (20 Desember 2026)

- `src/server/akun/validation.ts` — skema Zod akun: `kode` teks (trim,
  maks 32), `nama` (maks 200), `tipe` (`aset`/`hutang`/`modal`/
  `pendapatan`/`hpp`/`biaya`/`grup`/`ikhtisar`), `saldoNormal`
  (`debet`/`kredit`, wajib untuk non-grup dan boleh kosong khusus
  `grup`), `indukId` UUID opsional, `aktif` boolean opsional.
- `src/server/akun/service.ts` — daftar akun terfilter
  (`listAkunFiltered`: pencarian kode/nama, filter tipe & status,
  sortir, pagination di server, label induk via join), buat/ubah/hapus
  akun dengan validasi induk: induk harus milik klien yang sama,
  bukan akun itu sendiri, dan tidak membentuk siklus. Kode duplikat
  per klien ditolak unique index `akun(klien_id,kode)`.
- Route API (selalu verifikasi sesi, pesan dari `messages.ts`):
  `GET /api/akun` (daftar lintas-klien; parameter
  `q/klienId/tipe/status/sort/dir/page/pageSize`),
  `GET|POST /api/klien/[id]/akun`,
  `PUT|DELETE /api/klien/[id]/akun/[akunId]`.
- UI: menu COA terpisah di `/coa` (`app/(protected)/coa/CoaList.tsx`,
  item sidebar “COA”) dengan desain mengikuti halaman Klien:
  toolbar berisi pencarian, lalu dropdown filter klien (opsional —
  default “Semua klien” menampilkan akun semua klien lintas-klien
  lewat `GET /api/akun`), filter/import/export/kolom/tambah,
  datagrid “Data Akun” (Kode, Nama, Klien, Tipe, Saldo Normal, Induk,
  Status, Aksi) dengan sortir & pagination server-side, modal
  tambah/edit/hapus di halaman utama. Form tambah akun memilih
  kliennya sendiri, sedangkan edit/hapus mengikuti klien pemilik
  akunnya. Pesan error pada UI COA selalu diambil dari
  `message` respons API (fallback hanya konstanta `messages.ts` bila
  tidak ada respons, bukan teks buatan komponen). Komponen lama
  `AkunSection.tsx` dihapus karena digantikan halaman ini. Hapus akun
  beranak membuat akun anak kehilangan induknya (FK `set null` yang
  sudah ada). Awalnya bagian COA ditaruh di modal Detail Klien, lalu
  dipindahkan ke menu terpisah atas keputusan pemilik (20 Des 2026)
  karena modal terlalu sempit untuk daftar COA.
- Tidak ada perubahan database/migration: tabel `akun` sudah dibuat
  migration `0001`; pemetaan laporan (`baris_*_id`) belum dikerjakan
  (langkah 6).
- Kunci pesan baru: `AKUN_INVALID_DATA`, `AKUN_NOT_FOUND` di
  `src/lib/messages.ts`.

### Hasil verifikasi langkah 3 (20 Desember 2026)

- `npm test` — 14/14 lulus (5 test baru `tests/akun.test.ts` + 9 lama).
- `npm run lint` — hijau tanpa warning (import `SelectField` tak
  terpakai di `KlienList.tsx` dibersihkan sekalian).
- `npm run build` — hijau; route `/api/klien/[id]/akun` dan
  `/api/klien/[id]/akun/[akunId]` terdaftar.
- Uji runtime service ke database dengan klien uji sementara (grup +
  akun anak, induk tak dikenal ditolak, ubah nama berhasil, siklus
  induk ditolak, hapus akun) — lulus; klien uji dihapus kembali
  (cascade), tidak ada data uji tertinggal.
- Uji runtime daftar terfilter: pencarian “kas”, filter tipe `biaya`,
  pagination halaman 2, dan label induk (`1100`) benar; data uji
  dihapus kembali.

### Penyempurnaan modal Periode (20 Desember 2026)

- Menu titik tiga pada daftar klien kini hanya berisi **Periode**,
  **Edit**, dan **Hapus** (label “Detail” diganti “Periode”, judul
  modal menjadi “Periode”).
- Modal Periode berheader hanya “Periode {nama klien}” dan hanya
  menampilkan tabel Data Periode;
  di bawah tabel ada tombol “Tambah periode” rata kanan yang membuka
  modal input tambah periode terpisah (nama, tanggal mulai, tanggal
  akhir) dengan tombol Batal/Tambah periode rata kanan. Info klien
  read-only yang sebelumnya memenuhi modal dikeluarkan. Periode
  sengaja tetap diisi manual (keputusan pemilik, 20 Des 2026) —
  otomatisasi tahun belum diterapkan.
- Komponen baru `src/components/ui/DateField.tsx`: datepicker
  kalender (navigasi bulan, grid hari, nilai `YYYY-MM-DD`) mengikuti
  pola `SelectDropdown`; dipakai untuk tanggal mulai/akhir periode
  menggantikan input tanggal native. Form periode kini controlled
  (`periodeDraft`) agar tanggal terpilih langsung terikat.
- Verifikasi: `npm test` 14/14, `npm run lint` hijau, `npm run build`
  hijau.

### Seed data semua tabel non-user (20 Desember 2026)

- Script baru `scripts/seed-data.ts` (perintah `npm run db:seed:data`)
  mengisi keenam tabel non-user — `klien`, `periode_buku`,
  `baris_laporan`, `akun`, `tarif_pajak`, `saldo_awal_akun` — mengikuti
  pola `scripts/seed-admin.ts` dan bersifat idempotent (dicek per
  kunci uniknya, aman dijalankan ulang). Tabel `users` tidak disentuh;
  kolom audit diisi pengguna pertama bila ada, selain itu kosong.
- Isi seed: 12 klien contoh tersamar (`00.000.000.x-000.00x`;
  9 Badan dan 3 Orang Pribadi, beragam bentuk usaha dan industri),
  masing-masing dengan satu periode buku (2024/2025/2026), 14 baris
  laporan (NRC/LR + versi pajak), 15 akun COA contoh termasuk grup
  1100 dan pemetaan ke baris laporan, serta saldo awal seimbang
  (total Debet = Kredit = Rp100.000.000) untuk empat akun; ditambah
  4 tarif pajak global contoh dari file (PPh 21 tetap 6%, tenaga
  ahli 2,5%, PPh 23 2%, final 0,5%, berlaku mulai 2025).
- Script sudah dijalankan ke database pengembangan dan diverifikasi
  idempotent: total 12 klien, 12 periode, 168 baris laporan, 180
  akun, 4 tarif, 48 baris saldo awal, dan saldo awal semua periode
  seimbang.

### Perubahan hapus klien menjadi nonaktifkan (20 Desember 2026)

- Aksi pada daftar klien kini hanya **Periode, Edit, dan
  Nonaktifkan/Aktifkan** (label menyesuaikan status aktif klien).
  Konfirmasi memakai modal dengan tombol Nonaktifkan/Aktifkan yang
  memanggil `PUT /api/klien/[id]` dengan `aktif` yang dibalik;
  datanya tetap tersimpan. `klienSchema` kini menerima `aktif`
  opsional, dan update tanpa `aktif` tidak mengubah status.
  Akun milik klien nonaktif **tidak ditampilkan** di COA (daftar
  semua klien maupun per-klien memfilter `klien.aktif = true`),
  **tidak bisa dipilih** pada dropdown klien di COA, dan
  **perubahannya diblokir** API (`POST/PUT/DELETE` akun membalas
  `KLIEN_NONAKTIF` dari `src/lib/messages.ts`).
- Dropdown pada COA (toolbar dan form) kini mendukung type-ahead:
  mengetik langsung pada tombol dropdown memilih opsi yang cocok
  secara otomatis (atau menyorotnya bila popup terbuka), tanpa
  kotak input cari tambahan, dan popup dropdown
  dirender via portal berposisi fixed agar tidak terpotong modal —
  terutama pilihan Induk saat edit akun.
- Kolom Induk pada grid COA hanya menampilkan kode induknya.

## Saldo awal per periode (FR-06, 20 Desember 2026)

- Editor saldo awal dibuka dari tombol **Saldo awal** pada baris periode di
  modal Periode klien. Modal hanya berisi header "Saldo awal" dan grid akun
  klien (kecuali `grup` dan `ikhtisar`) dengan kolom Debet/Kredit; baris
  total debet/kredit + status Seimbang/Belum seimbang berada di footer
  grid di atas pagination. Grid modal Periode dan modal Saldo awal
  memakai pola datagrid menu utama (sort header + footer pagination
  10/25/50 + muat ulang), client-side karena datanya sudah ter-load penuh;
  input saldo awal hanya me-render baris halaman aktif, total D/K tetap
  atas semua akun. Kedua modal memakai lebar `wide` dan body grid
  `h-auto` (tinggi mengikuti isi) agar tidak ada scrollbar internal.
- Endpoint `GET|POST /api/klien/[id]/periode/[periodeId]/saldo-awal`:
  simpan bersifat ganti-semua dalam satu transaksi (hapus lama, insert baru;
  baris nol dilewati). Server otoritatif: akun harus milik klien dan bukan
  grup/ikhtisar, satu sisi per akun (juga dicek constraint tabel), dan
  **total debet = total kredit** dihitung dalam sen (bigint) — tidak seimbang
  ditolak `SALDO_AWAL_TIDAK_SEIMBANG`; periode/klien tidak ditemukan dan
  klien nonaktif mengikuti pola pesan existing.
- Angka dari UI boleh format Indonesia (`parseAngkaId`), dikirim sebagai
  string desimal kanonik dan divalidasi zod (`saldoAwalSchema`).

## Pemetaan akun ke baris laporan (FR-04, 20 Desember 2026)

- Modul server `src/server/barislaporan/`: list per klien (opsional filter
  jenis), buat baris (induk harus seklien & sejenis), dan salin template
  idempoten (lewati kode yang sudah ada per jenis).
- Template awal (`TEMPLATE_BARIS_LAPORAN`, 39 baris) diturunkan dari
  kategori PRD FR-70/71/74: NRC 15 baris (aset lancar/tetap/tidak berwujud,
  hutang, modal), LR manufaktur 19 baris (penjualan → HPP → laba kotor →
  biaya → laba setelah pajak), NRC-PAJAK 2 baris ringkas, LR-PAJAK 3 baris.
  Belum struktur induk (subtotal adalah baris perlakuan, bukan agregasi).
- Endpoint `GET|POST /api/klien/[id]/baris-laporan` dan
  `POST /api/klien/[id]/baris-laporan/template`.
- Form COA (buat/edit) kini wizard 2 langkah: langkah 1 berisi klien (mode
  buat), kode, nama, tipe, saldo normal, induk (tombol Lanjut memvalidasi
  isian wajib termasuk saldo normal untuk tipe non-grup); langkah 2 berisi
  4 dropdown pemetaan (Baris NRC/LR/NRC Pajak/LR Pajak, opsi "Tidak
  dipetakan"), status, tombol Kembali, dan Simpan/Tambah akun. Isinya
  baris laporan milik
  klien terpilih; bila klien belum punya baris laporan, tombol "Salin template
  baris laporan" muncul sejajar tombol simpan. Server memvalidasi FK: harus milik klien
  yang sama dan jenisnya cocok per kolom (`akunSchema` + `isValidPemetaan`).
- UI kelola baris laporan (daftar/tambah manual dari halaman khusus) belum
  dibuat — endpoint buat/list sudah tersedia.

## Seeding ulang dari nol (20 Desember 2026)

- Script baru `scripts/reset-db.ts` (`npm run db:reset`) mengosongkan semua
  tabel publik (`TRUNCATE ... RESTART IDENTITY CASCADE`, didahului log
  jumlah baris tiap tabel).
- `scripts/seed-data.ts` diselaraskan dengan kode terkini: baris laporan
  memakai `TEMPLATE_BARIS_LAPORAN` bersama (39 baris/klien) menggantikan
  definisi lama 14 baris, dan pemetaan `AKUN_SEEDS` kini menunjuk kode
  template baru (mis. Kas Kecil → NRC "2"). Saldo awal seed tetap seimbang
  per periode (25jt + 75jt D = 40jt + 60jt K).
- Urutan seeding ulang: `npm run db:reset` → `npm run db:seed` →
  `npm run db:seed:data`. Terverifikasi: 12 klien × (15 akun, 39 baris
  laporan), 48 baris saldo awal di 12 periode semuanya seimbang, 4 tarif
  global, pemetaan terisi (NRC 108, LR 60, NRC-Pajak 108, LR-Pajak 36 dari
  180 akun), `batch_impor` kosong.

## Tarif pajak (FR-08) — selesai 22 Desember 2026

- CRUD penuh tarif di halaman `/tarif` (menu sidebar "Tarif Pajak") dengan
  **standar UI halaman daftar COA** (`docs/DESIGN.md`): toolbar Search →
  filter klien (**"Semua klien"** default, lalu Global/klien) → Filter
  (Jenis) → Import → Export → Kolom → Tambah; `DataGrid` dengan sort dan
  **footer pagination** server (`page`/`pageSize`/`sort`/`dir`/`q`).
  Import memakai modal shared modul 11 (definisi `tarif` di
  `IMPORT_DEFINITIONS`, chunk divalidasi schema + cek overlap, rollback
  via `batch_impor_id`); konteksnya mengikuti filter klien
  (terpilih = per klien, lainnya = global — disetujui pemilik).
- Cakupan: tarif **global** (`klien_id` null) dan **per klien** dalam satu
  halaman; pilihan cakupan hanya saat buat, tidak diubah saat edit.
- Keputusan (disetujui pemilik 22 Des 2026): `parameter` adalah **objek JSON
  bebas opsional** pada tahap ini; bentuk typed per jenis (PTKP per status,
  lapisan progresif OP, batas omzet final UMKM) ditentukan saat modul
  pemakainya dikerjakan (06/08) dan dicatat di TRD 5.4. `parameter` **tidak
  ditampilkan di UI** (tanpa editor JSON) sampai bentuk typed-nya ditentukan
  — tidak ada perhitungan yang membacanya saat ini; nilai lama dipertahankan
  apa adanya saat edit. Rentang berlaku yang
  **tumpang tindih** untuk jenis + cakupan sama **ditolak** (409) agar lookup
  "tarif berlaku pada masa itu" selalu tunggal.
- Endpoint: `GET/POST /api/tarif`
  (`?klienId=<""|global|uuid>&q=&jenis=&sort=&dir=&page=&pageSize=`),
  `PUT/DELETE /api/tarif/[id]`; pesan baru `TARIF_INVALID_DATA`,
  `TARIF_NOT_FOUND`, `TARIF_OVERLAP` di `src/lib/messages.ts`.
- **Perubahan DB (disetujui pemilik 22 Des 2026):** migration `0003` —
  tambah kolom `tarif_pajak.batch_impor_id` (FK `batch_impor`, on delete
  set null) + indexnya, dan nilai `'tarif'` pada check
  `batch_impor_jenis_check`. Aditif/nullable; terverifikasi terpasang
  (query "Semua klien" menampilkan 4 tarif global seed).
- File: `src/server/tarif/{validation,service}.ts`,
  `app/api/tarif/{route,[id]/route}.ts`,
  `app/(protected)/tarif/{page,TarifList}.tsx`, `tests/tarif.test.ts`.
- Verifikasi: `npm run test` 37 lulus (schema + fungsi murni
  `rentangTumpangTindih` + pemetaan definisi impor tarif), `npm run lint`
  bersih, `npm run build` hijau (route `/tarif`, `/api/tarif`,
  `/api/tarif/[id]` terdaftar); migration `0003` terpasang dan query
  "Semua klien" menampilkan 4 tarif global seed.

## UI kelola baris laporan + edit/hapus periode — selesai 22 Desember 2026

- Halaman `/baris-laporan` (menu sidebar "Baris Laporan") mengikuti standar
  `docs/DESIGN.md`: search, filter klien "Semua klien", Filter Jenis,
  Export, Kolom, Tambah, sort, footer pagination server. **Tanpa Import**
  (belum ada definisi impor baris laporan; salin template tetap lewat form
  COA). Tambah/edit memilih induk dari baris sejenis seklien; hapus
  mengosongkan pemetaan akun (FK `set null`).
- Endpoint baru: `GET /api/baris-laporan` (`listBarisLaporanFiltered`),
  `PUT/DELETE /api/klien/[id]/baris-laporan/[barisId]` (update menolak
  induk yang merupakan keturunannya sendiri); pesan baru
  `BARIS_LAPORAN_NOT_FOUND`.
- Periode: edit/hapus tersedia di modal Periode halaman Klien
  (`PUT/DELETE /api/klien/[id]/periode/[periodeId]`,
  `getPeriodeById`/`updatePeriode`/`deletePeriode`; hapus periode ikut
  menghapus saldo awalnya via cascade). Form create/edit periode disatukan
  (`renderPeriodeForm`).
- Koreksi catatan lama: Edit Klien dan Nonaktifkan/Aktifkan klien di UI
  sebenarnya **sudah tersedia** sebelum sesi ini (modal edit + toggle
  status); "hapus klien" di UI memang disengaja berupa nonaktif, bukan
  hard-delete.
- Optimasi: pemuatan opsi klien yang sebelumnya diduplikasi di
  CoaList/TarifList/BarisList diekstrak ke `ambilOpsiKlien()`
  (`src/lib/opsi-klien.ts`).
- Verifikasi: `npm run lint` bersih, `npm run test` 37 lulus,
  `npm run build` hijau; `listBarisLaporanFiltered` terverifikasi baca DB
  (468 baris dari 12 klien seed).

## Sisa / tindak lanjut

- Langkah 5: template garmen (akun + baris laporan) saat klien dibuat —
  sisa formal modul 01.
- Pemetaan laporan (FR-04) selesai 20 Des 2026, tarif (FR-08) selesai
  22 Des 2026; impor COA sudah selesai lewat modal impor modul 11.
