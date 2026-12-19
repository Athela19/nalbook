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

## Sisa / tindak lanjut

- Langkah 3: CRUD akun COA manual.
- Langkah 4: editor saldo awal per periode (cek total D = K).
- Langkah 5: template garmen (akun + baris laporan) saat klien dibuat.
- Langkah 6: pemetaan laporan, tarif, dan impor COA (menunggu keputusan
  dependency SheetJS).
- Ubah/hapus klien dan periode belum tersedia (hanya buat dan tampil).
