# TRD — nalbook: Rancangan Teknis

Versi 0.2 · 19 Desember 2026 · Status: draf, keputusan bertanda **[putuskan]** menunggu konfirmasi pemilik
Acuan: [`docs/PRD.md`](./PRD.md) (kebutuhan FR/BR), [`docs/ERD.md`](./ERD.md) (model data),
[`docs/refs/`](./refs) (file referensi), katalog jasa di `docs/refs/JASA.md`.

## 1. Tujuan dokumen

Menjabarkan **bagaimana** aplikasi dibangun: arsitektur, stack, model data,
mesin perhitungan, impor/ekspor Excel, keamanan, dan strategi pengujian —
cukup rinci untuk mulai membangun Rilis 1 (`docs/plans/`), tanpa menutup
perubahan pada rilis berikutnya.

## 2. Kondisi saat ini (terverifikasi)

| Komponen | Kondisi |
| --- | --- |
| Framework | Next.js 16.5.3 (App Router), React 19.3.1, TypeScript 5, Tailwind CSS 4 |
| Halaman | Halaman utama terproteksi + `/login` aktif (fondasi auth, `docs/feat/00-auth-login.md`); fitur kertas kerja belum ada |
| Backend/data | PostgreSQL via `DATABASE_URL` + Drizzle (tabel `users` terpasang), auth cookie+refresh aktif; storage & library Excel/PDF belum ada |
| Dokumentasi | `docs/PRD.md`, `docs/TRD.md` (file ini), `docs/ERD.md`; folder `docs/feat`, `docs/plans`, `docs/refs` |

Konvensi Next.js mengikuti dokumentasi bawaan paket di
`node_modules/next/dist/docs/` (dibaca sebelum menulis kode):

- Halaman/layout adalah **Server Components** secara default; interaktivitas
  browser (grid kas, editor jurnal) memakai **Client Components** (`"use client"`).
- Mutasi dari form memakai **Server Actions**; upload/impor, ekspor, dan
  endpoint file memakai **Route Handlers** (`app/**/route.ts`) — bukan API
  terpisah pada versi awal.
- Data hanya diakses dari server; secret tidak pernah dikirim ke client.

## 3. Keputusan arsitektur

### 3.1 Bentuk aplikasi: modular monolith di Next.js

Satu aplikasi Next.js App Router, dipisah per modul domain (bukan microservice):

```
app/                      # routing saja (tipis)
  (authenticated)/        # layout ber-login: beranda, klien, kertas kerja, pajak, SPT, arsip
  api/                    # route handlers: impor, ekspor, unduh/unggah dokumen
src/
  server/                 # data layer & business logic (server-only)
    db/                   # skema & klien DB
    auth/                 # sesi & peran
    modules/
      klien/  akun/  kasbank/  penjualan/  pembelian/  ws/  adj/
      aset/   pajak/  laporan/  spt/        arsip/      impor/  ekspor/
  components/             # UI bersama (grid, tabel laporan, dialog)
  lib/                    # util murni: uang, tanggal, format id-ID, kode akun
```

Aturan: `app/` tidak berisi logika bisnis; logika berada di `src/server/modules/*`
dan dapat diuji tanpa HTTP. Modul berkomunikasi lewat fungsi service + query DB,
bukan saling memanggil route handler.

### 3.2 Stack yang diusulkan

| Kebutuhan | Pilihan | Alasan / status |
| --- | --- | --- |
| Database | PostgreSQL via `DATABASE_URL` (hosted Neon, `sslmode=require`) ✅ | Agregasi WS/pivot/equalisasi berat di sisi SQL. Tanpa Docker (keputusan pemilik). |
| ORM & migrasi | Drizzle ORM + drizzle-kit ✅ (bukan Prisma) | Query builder + SQL mentah untuk agregasi kompleks; skema TS sesuai stack. |
| Auth | Custom cookie + JWT (`jose`) + refresh token ✅ (bukan Auth.js) | Login-only tanpa register, satu tabel `users` (bab 8.1). |
| Penyimpanan file | Object storage kompatibel S3 (MinIO lokal/dev, S3 prod), diakses lewat satu interface `Storage` | Dokumen arsip, BPE, file impor mentah. **[putuskan: provider]** |
| Excel baca | SheetJS (`xlsx`) ✅ | Terpasang untuk modal impor shared (parse sheet pertama di client); membaca semua sheet KK/LK, tanggal serial Excel, paste dua arah menyusul di importer per jenis. |
| Excel tulis | ExcelJS ✅ | Terpasang untuk template impor; styling ekspor (header, format rupiah, lebar kolom, freeze pane) meniru file referensi menyusul di profil ekspor. |
| PDF | Cetak dari halaman laporan (`window.print` + stylesheet) v1; generator PDF bila perlu **[putuskan]** | Hindari dependensi berat di awal. |
| Uang | `numeric(19,2)` di DB; desimal string/`decimal.js` di TS | BR-12: bukan float JS. |
| Kisi data | Komponen tabel custom + virtualisasi baris untuk grid besar **[putuskan: library grid]** | Buku kas bisa 50.000 baris/periode (PRD bab 11). |
| Pengujian | Vitest (unit engine), integrasi impor golden file, Playwright (e2e, fase lanjut) | Lihat bab 10. |
| Dev lokal | PostgreSQL eksternal via `DATABASE_URL`; **tanpa Docker** ✅ | `sslmode=require` untuk hosted PG yang mewajibkan SSL; Pool aplikasi memasang SSL untuk host non-loopback. |

Tidak ada dependensi yang ditambahkan sebelum rencana di `docs/plans/` terkait
dijalankan; setiap penambahan dicatat di file `docs/feat/`-nya.

## 4. Model data (ringkasan; detail di ERD.md)

Prinsip:

1. **Semua data terikat klien** (`klien_id`) dan, untuk data periode, **periode buku**
   (`periode_id`). Query modul selalu difilter keduanya — isolasi multi-klien
   bukan tempelan (PRD FR-01, bab 13).
2. **Kode akun adalah teks** (`varchar`), unik per klien. Kepala/kategorisasi
   dipertahankan sebagai akun bertipe `grup` (1100, 1120, 1150, dst.) seperti WS.
3. **Transaksi sumber adalah fakta**; jurnal adalah derivasi yang dapat dibuat
   ulang. Setiap baris jurnal menyimpan `sumber_tipe` + `sumber_id` agar
   drill-down (FR-31) dan pembuatan ulang ADJ otomatis (FR-43) tetap konsisten.
4. **Nominal** `numeric(19,2)`; tanggal `date`; created/updated oleh + waktu
   pada semua tabel yang bisa diubah.

Kelompok entitas (nama tabel usulan):

| Kelompok | Tabel kunci |
| --- | --- |
| Pengguna | `users` (login-only, terimplementasi); `organisasi`/`pengguna_organisasi` ditunda |
| Klien & periode | `klien`, `periode_buku` (terimplementasi, migrasi `0001`); `engagement`, `checklist_layanan` (menyusul) |
| Master | `akun`, `baris_laporan`, `tarif_pajak`, `saldo_awal_akun` (tabel dibuat migrasi `0001`; UI/service CRUD COA, pemetaan laporan, tarif, dan saldo awal tersedia — modul 01, Desember 2026) |
| Buku kas/bank | `buku_kas_bank`, `transaksi_buku` (tanggal, keterangan, akun_lawan, pihak_nama, masuk, keluar, buku_id, sumber_buku dinyatakan oleh buku) |
| Penjualan/pembelian | `faktur_penjualan`, `baris_pembelian` (kategori, masa), `biaya_non_mutasi`, `stok_opname` |
| Jurnal | `jurnal` (nomor, tanggal, kategori ADJ 1–6, sumber), `baris_jurnal` (akun, debet, kredit) |
| Aset | `aset_tetap`, `jadwal_penyusutan` (per periode × komersial/fiskal) |
| Pajak | `pajak_bulanan` (masa × jenis × DPP × tarif × pajak), `omzet_final` (entitas × masa × fix/terlapor), `bukti_potong`, `koreksi_fiskal` |
| SPT & penyelesaian | `perhitungan_spt` (parameter hasil hitung, bukan file), `pembayaran_pajak` (billing, nominal, status), `pelaporan_spt` (coretax, BPE) |
| Arsip & kontrol | `dokumen_arsip`, `temuan`, `skenario_tax_planning`, `batch_impor`, `jejak_audit` |

Derivasi, bukan tabel utama: neraca lajur, pivot bulanan, subledger piutang/hutang,
equalisasi, dan laporan adalah **query agregasi** atas tabel fakta + pemetaan akun.
Snapshot hasil hanya disimpan setelah periode dikunci (untuk PDF/ekspor yang
reproduktibel), bukan untuk perhitungan harian.

### Indeks minimum

- `transaksi_buku (periode_id, buku_id, tanggal)`, `(periode_id, akun_lawan_id)`, `(periode_id, pihak_nama)`
- `faktur_penjualan (periode_id, tanggal)`, `(periode_id, customer_nama)`
- `baris_jurnal (jurnal_id)`, `(akun_id)`; `jurnal (periode_id, sumber_tipe, sumber_id)`
- `baris_pembelian (periode_id, masa, kategori)`
- `pajak_bulanan (klien_id, masa, jenis_pajak)` unik; `omzet_final (klien_id, entitas, masa)` unik
- `akun (klien_id, kode)` unik; `periode_buku (klien_id, tanggal_mulai)` unik; `baris_laporan (klien_id, jenis, kode)` unik; `klien (npwp)` unik bila terisi (semuanya terpasang di migrasi `0001`)

## 5. Mesin perhitungan

### 5.1 Jurnal derivasi (BR-01, BR-02)

- Buku kas/bank: satu baris `transaksi_buku` → satu jurnal 2 baris
  (akun buku × akun lawan) dengan `sumber_tipe='transaksi_buku'`.
  Uang masuk: D akun buku / K akun lawan. Uang keluar: kebalikannya.
- Penjualan: faktur → jurnal pada tanggal faktur:
  D piutang dagang (neto setelah diskon/konsinyasi/fee dan PPh makloon sesuai
  kolom file), K penjualan (per kode akun penjualan), dengan ongkir ke
  pendapatan/biaya pengiriman mengikuti pemetaan klien.
- Pembelian: rekap per kategori per masa (atau per faktur pembelian bila tersedia)
  → D pembelian/persediaan/biaya maklun, K hutang dagang/maklun.
- Pembayaran piutang/hutang lewat kas sudah tercakup BR-02 — tidak diakui ulang.
- ADJ manual/templat: jurnal biasa dengan `kategori` 1–6 sesuai file
  (penjualan, pembelian/biaya, persediaan, reclass, hutang pajak, penyusutan).
  Jurnal templat yang bersumber modul (penyusutan, hutang pajak, penjualan dari
  buku) dibuat/diubah oleh service modulnya; input manual mengunci nominalnya.

### 5.2 Neraca lajur (BR-03)

WS adalah agregasi `baris_jurnal` per akun untuk satu periode, dipecah per
`sumber_tipe`/buku untuk kolom mutasi seperti file:
saldo awal (dari saldo awal akun, FR-06) + ΣD/ΣK per sumber + ΣD/ΣK ADJ →
total D/K → saldo akhir D atau K. Saldo awal periode berikutnya = saldo akhir
periode sebelumnya yang dikunci (atau saldo awal baru dari template).

Kolom rekonsiliasi (FR-32) membandingkan saldo akhir akun dengan bukti eksternal
per akun: saldo buku kas vs rekening koran, piutang vs subledger, persediaan vs
stok opname, hutang vs subledger. Bukti disimpan sebagai angka terinput
(`rekonsiliasi_akun` per periode/akun) — sumbernya impor atau ketik manual.

### 5.3 Laporan (BR-04, BR-05, BR-09)

- Pemetaan akun → baris disimpan sebagai FK ke baris laporan template klien
  (`akun.baris_nrc_id`, `akun.baris_lr_id`, `akun.grup_pajak`), bukan teks (FR-04).
- NRC: Σ akun per baris aset (sisi D−K) dan hutang/modal (K−D); baris laba
  periode berjalan dihitung dari LR dan ditambah ke modal di NRC.
- LR manufaktur: baris-baris pembelian/persediaan diambil dari saldo akun
  persediaan & pembelian sesuai pemetaan khusus HPP (FR-71): persediaan awal
  = saldo awal akun persediaan, persediaan akhir = −saldo akhir akun persediaan,
  pembelian = saldo akun pembelian. Pemetaan ini bagian dari template klien,
  bukan rumus global.
- Komersial/Koreksi/Fiskal: Fiskal = Komersial + koreksi (BR-09) dari tabel
  `koreksi_fiskal` per akun; % penjualan = baris ÷ penjualan komersial.
- Versi pajak: agregasi ulang dari akun dengan `grup_pajak` (mis. Kas dan Bank,
  Hutang, Hutang Pajak pada NRC-PAJAK file), bukan dari teks klasifikasi.
- Komparasi Data ORI (FR-73): angka internal klien diimpor sebagai dataset
  terpisah (`data_ori_baris`: laporan, baris, kolom, nilai) lalu dibandingkan
  baris per baris; selisih adalah hasil query, bukan sel formula.

### 5.4 Pajak (BR-06…BR-08, FR-60…FR-63)

- `tarif_pajak` bertanggal berlaku: `jenis`, `berlaku_dari`, `berlaku_sampai`,
  `tarif_persen`, `parameter` (objek kecil ter-typed per jenis, mis. batas
  omzet final UMKM, kelompok aset fiskal, PTKP per status). Keputusan
  22 Des 2026 (FR-08 tahap awal): `parameter` disimpan sebagai objek JSON
  bebas opsional; bentuk typed per jenis ditentukan saat modul pemakainya
  dikerjakan (06/08), bukan sekarang. Rentang berlaku yang tumpang tindih
  untuk `jenis` + cakupan (`klien_id`/global) yang sama ditolak service,
  agar lookup tarif berlaku selalu tunggal.
- `pajak_bulanan` dihitung dari DPP terinput/impor × tarif berlaku pada masa itu.
  Nilai contoh file (tetap 6% dari DPP, tenaga ahli 2,5%, PPh 23 2%, final 0,5%)
  hanya menjadi baris konfigurasi awal, dapat diubah per klien/masa.
- `omzet_final` per entitas omzet (klien dapat punya >1, kasus Pak Frans pada
  file): omzet buku, omzet terlapor, terutang, status. Entitas omzet = kolom
  bebas per klien, bukan akun.
- Hutang pajak masa Desember dijurnal otomatis dari `pajak_bulanan` masa 12
  (dan PPh 4(2) final dari `omzet_final`) ke akun hutang pajak pemetaan klien.
- Equalisasi (FR-62) adalah query berpasangan terdefinisi:
  (rekap pajak masa vs mutasi akun gaji/upah/biaya terkait),
  (penjualan LR vs DPP omzet final), (tenaga ahli+maklun vs DPP PPh 21 tenaga ahli).
  Hasilnya disimpan sebagai baris `temuan`/penjelasan, bukan angka edit di laporan.

### 5.5 SPT dan Tax Planning (FR-80…FR-87, rilis 3–4)

- Perhitungan sebagai fungsi murni atas data periode + tarif konfigurasi:
  OP — PTKP per status, PKP, tarif progresif, kredit bukti potong;
  Badan — laba fiskal, kompensasi kerugian, tarif badan vs final UMKM,
  kredit PPh 22/23/25, PPh 29.
- Hasil tersimpan sebagai `perhitungan_spt` (parameter & hasil) agar draft SPT
  dapat dicetak ulang tanpa menghitung ulang dari data yang mungkin sudah berubah;
  perubahan data setelah hitung menandai draft “perlu hitung ulang”.
- Checklist, billing, pembayaran, pelaporan/BPE adalah data pencatatan biasa
  (bab 4), tidak ada panggilan API ke DJP/Coretax.
- Tax Planning: `skenario_tax_planning` menyimpan asumsi proyeksi (penjualan,
  biaya, laba) dan hasil hitung; laporan digabung dari temuan & equalisasi.

## 6. Impor Excel

Endpoint: Route Handler `POST /api/impor/:jenis` menerima upload → simpan mentah
ke storage dengan `batch_impor` → parsing di server.

1. **Deteksi jenis file** dari nama sheet & baris header
   (KK 15 sheet, buku penjualan, buku pembelian bulanan, WS bulanan internal,
   mutasi bank, stok opname, data ORI laporan).
2. **Pemetaan kolom** tersimpan per `(klien_id, jenis_file, nama_sheet)` —
   pengguna memetakan header sumber ke kolom tujuan sekali, dipakai berikutnya.
3. **Pratinjau & validasi** sebelum commit: baris ditolak/diperbaiki ditampilkan
   dengan nomor baris sumber dan alasannya (FR-94, FR-05). Tidak ada penulisan
   parsial diam-diam: batch `belum-commit | ter-commit | gagal`.
4. **Normalisasi wajib**:
   - Kode akun float → teks 2 desimal (`1170.08999…` → `1170.08`,
     `6200.17100003` → `6200.17`), lalu cek tabrakan
     (`6200.02` untuk Gaji **dan** Upah pada contoh file wajib diputus pengguna:
     buat kode baru / gabung), nama di-trim, kode kosong/ganda dilaporkan.
   - Tanggal serial Excel (mis. 45660, 45972) → `date`; tanggal 0/1900 → error
     yang harus diperbaiki.
   - Angka teks format Indonesia (titik ribuan, koma desimal, `()` negatif)
     → desimal; baris total/subtotal file (mis. baris “TOTAL”, “Selisih”)
     dilewati dengan daftar sheet/baris yang dilewati.
5. **Idempotensi**: kunci unik + hash konten baris per batch mencegah impor
   ganda; impor ulang menimpa batch yang belum ter-commit saja.
6. Setiap baris terimpor menyimpan `batch_impor_id` + nomor baris sumber untuk
   penelusuran (seperti drill-down FR-31).

Modal impor shared (`src/components/ui/ImportModal.tsx`, modul 11 sebagian):
alur format data (header bertanda * untuk kolom wajib) + unduh template (ExcelJS) → unggah & parse di client
(SheetJS) → preview + validasi per baris → proses **chunking dinamis per request** (<100 baris: 20/chunk; 100–1000: 200/chunk; >1000: 2000/chunk), progress bar sesuai baris ter-ACK, tanpa retry.
Tiap chunk di-insert langsung dalam satu transaksi per chunk dengan flag
**`batch_impor_id` = id baris `batch_impor`; kegagalan (validasi/duplikat/network)
memicu abort otomatis yang menghapus semua baris berflag itu dan menandai batch
`gagal` (rollback kompensasi — bukan satu transaksi lintas request). Menu
Impor & Ekspor di sidebar dihapus; impor selalu modal di halaman modulnya.
Ekspor per-menu memakai modal progress (`ExportModal`): klik Export langsung
memulai pengambilan **chunking dinamis yang sama** (chunk pertama probe 1 baris
untuk total, lalu 20/200/2000 per chunk mengikuti total), progress bar sesuai
baris ter-ACK, tanpa retry; selesai → unduh CSV kolom tampil terfilter (format
lama dipertahankan) + alert hasil. Profil ekspor Excel penuh tetap modul 11.

Kertas kerja lama (FR-94) memakai jalur sama: buku kas dari sheet BANK/KAS,
ADJ dari sheet ADJ, aset dari PENYUSUTAN, DPP dari PAJAK.

## 7. Ekspor Excel & PDF

- **Profil ekspor** sebagai konfigurasi nama sheet → query:
  profil `kertas-kerja` (15 sheet KK) dan profil `lk-final` (25 sheet LK termasuk
  gabungan kas, rekap piutang/hutang, PP 55, equalisasi). Kolom dan urutan
  mengikuti file referensi; judul dari klien/periode (bukan teks tertanam file).
- Nilai selalu ditulis; rumus hanya untuk total sederhana bila profil memintanya
  (keputusan per profil, PRD bab 15 pertanyaan 4) **[putuskan]**.
- Ekspor adalah Route Handler yang men-stream file `.xlsx`; PDF laporan dari
  halaman cetak laporan yang sama (bab 3.2).
- Ekspor dilarang bila pemeriksaan kunci gagal (FR-90): UI menampilkan daftar
  pemeriksa yang gagal, bukan file dengan selisih diam-diam.

## 8. Keamanan dan otorisasi

| Peran | Cakupan |
| --- | --- |
| Admin konsultan | Semua klien organisasinya, pengguna, tarif global |
| Staf pembukuan | Kertas kerja klien yang ditugaskan (input/impor/ADJ) |
| Staf pajak | Pajak bulanan, SPT, checklist, arsip pajak klien yang ditugaskan |
| Reviewer | Baca semua modul klien tugasnya, temuan, kunci/buka periode |
| Klien (baca, fase 4) | Hanya kliennya sendiri: status layanan, BPE, LK final |

Penegakan: pemeriksaan peran dan `klien_id` ada di layer service server; UI
hanya menyembunyikan menu. Semua service menerima konteks
`{ pengguna_id, organisasi_id, peran }`. Upload dokumen divalidasi tipe/ukuran
dan dilayani lewat Route Handler berotorisasi (bukan URL publik).
`jejak_audit` mencatat `pengguna_id`, aksi, entitas, sebelum/sesudah ringkas
(untuk nominal: nilai lama/baru).

### 8.1 Autentikasi login-only (terimplementasi, `docs/feat/00-auth-login.md`)

- **Tanpa register.** Akun dibuat lewat `npm run db:seed` dari env lokal
  (`SEED_ADMIN_NAME/EMAIL/PASSWORD`; default email `admin@nalbook.local`,
  `role=admin`). Password tidak pernah ditulis di repo — hanya hash Argon2id.
- **Access token:** JWT HS256 (`jose`) 15 menit, payload `{sub, role}`,
  cookie `nalbook_access` httpOnly `Path=/`. Masa berlaku dihitung dari
  waktu token dibuat, bukan waktu user login — entah cookie masih ada
  atau tidak, server akan menolak JWT setelah 15 menit. Cookie access
  kini dipasang max-age 7 hari agar browser tetap mengirimkannya pada
  request halaman, sehingga pengguna tidak langsung dilempar ke login
  begitu token sudah habis; server tetap menolak JWT kadaluwarsa (15 menit),
  tetapi jalur refresh masih bisa dipanggil (lihat "Penjagaan").
- **Refresh token:** opaque 7 hari, cookie `nalbook_refresh` httpOnly
  `Path=/api/auth`; di DB hanya hash HMAC-nya pada baris `users` yang sama
  (satu sesi aktif per user). Rotasi setiap refresh; replay token lama
  ditoleransi 10 detik (refresh ganda), setelah itu sesi dicabut.
- **Endpoint:** `POST /api/auth/login | refresh | logout`,
  `GET /api/auth/me`. Error login generik; 5× gagal → kunci 15 menit
  (kolom `failed_login_count`/`locked_until` di `users`).
- **Format response seragam:** semua endpoint membalas envelope
  `{ ok, data }` (sukses) atau `{ ok: false, code, message }` (gagal)
  lewat helper `src/server/api/response.ts`. Seluruh teks pesan response
  hanya boleh berada di satu file `src/lib/messages.ts` (diimpor server
  dan client; client menampilkan `message` dari API, fallback ke konstanta
  yang sama). Teks UI statis bukan response dan tetap di komponen.
- **CRUD lewat API:** semua operasi data (termasuk pencarian, filter,
  sortir, pagination) dieksekusi server lewat API route; client hanya
  menangani UI dan memanggil API (pencarian ter-debounce 400ms).
  Halaman tidak mengakses database langsung untuk CRUD. Di dalam
  halaman utama tiap modul tidak ada page terpisah untuk detail, edit,
  hapus, import, atau export — semuanya modal di halaman utama
  (route placeholder menu modul tetap berupa halaman utama modulnya).
- **Penjagaan:** `proxy.ts` hanya optimistic check keberadaan cookie;
  verifikasi sebenarnya di DAL `getCurrentUser()` (JWT + user aktif di DB,
  di-cache per request). Cookie refresh disediakan dengan Path `/api/auth`,
  sehingga client (SessionRefresher di layout terproteksi) bisa memanggil
  `POST /api/auth/refresh` bila access token sudah 15 menit, memperbarui
  JWT & cookie tanpa perlu login ulang; refresh turut berotasi setiap kali
  dipakai. Setiap halaman terproteksi sekarang bisa refresh secara proaktif
  sebelum 15 menit habis; bila refresh gagal (termasu 7 hari habis atau
  sesi dicabut), dialihkan ke `/login`. Selain itu `SessionRefresher`
  membungkus `window.fetch` di layout terproteksi: panggilan API apa pun yang
  membalas 401 memicu satu refresh token (single-flight), lalu request aslinya
  diulang sekali — pengguna tidak perlu refresh browser manual saat access
  token kedaluwarsa di tengah sesi. Refresh gagal mengarahkan ke `/login`;
  endpoint `/api/auth/*` sendiri tidak ikut dibungkus agar tidak loop.
- **Env:** `DATABASE_URL`, `AUTH_SECRET` (≥32 karakter, untuk signing JWT
  dan HMAC refresh), `SEED_ADMIN_*`. Lihat `.env.example`.
- **UI login:** mode terang saja (tidak ada dark mode); semua warna kustom
  hanya sebagai token di `app/globals.css` (`primary`, `secondary`,
  `tertiary`, `inverse`, `overlay`) dan kode hanya memakai kelas token
  tersebut. Heading “Masuk” rata tengah; tombol submit
  nonaktif sampai email berformat valid dan password terisi, lalu saat
  loading mengecil menjadi lingkaran spinner (transisi 300ms) dan kembali
  normal bila gagal; state loading direset saat pengguna kembali ke
  `/login`. Pesan error tampil rata tengah di bawah tombol. Navigasi
  aplikasi hanya sidebar (`src/components/ui/AppSidebar.tsx` dalam
  layout grup `(protected)`); semua komponen client berada di
  `src/components/ui/` — tidak ada komponen khusus per fitur (form login
  dirangkai di `app/login/page.tsx` dari `Form` bersama, logout
  dirangkai di sidebar dari `Button` bersama, form klien/periode
  dirangkai di tempat pemakaiannya dari `Form` + field bersama). Field
  data wajib bertanda `*` merah (login tanpa tanda); field opsional
  hanya label polos; `SelectField`
  memakai chevron kustom di dalam padding kanan. Request API tanpa sesi
  membalas 401 envelope (Proxy hanya mengarahkan route halaman).
  Halaman klien memakai datagrid bergaya admin klasik (band judul
  “Data Klien”, header terang sticky dengan indikator sortir (pengaturan
  sort lewat dropdown Urutkan berisi select box), container
  mengisi sisa viewport dengan margin sama di semua sisi, area tabel
  fixed setinggi header + 10 baris @44px sehingga baris data tidak
  meregang, pojok kotak, footer pagination ala referensi: pemilih baris
  per halaman, tombol halaman pertama/sebelumnya/berikutnya/terakhir,
  muat ulang, serta teks jumlah data). Semua modal memakai gaya panel
  dropdown filter (kotak, border, shadow, padding atas) dengan select
  box untuk sort dan input pilihan lain; detail/edit/nonaktifkan/import/export
  klien adalah modal di halaman utama, bukan page terpisah. Toolbar
  pencarian “Cari…”, dropdown Filter checkbox jenis/status (pola sama
  dengan dropdown Kolom), tombol import/export (import membuka modal
  informasi modul 11; export membuka modal progress chunking dinamis lalu
  mengunduh CSV terfilter sesuai kolom tampil, tanpa modal wizard), dropdown Kolom untuk
  tampil/sembunyi kolom, dan tombol Tambah primary di ujung kanan. Sel data
  kosong tampil kosong tanpa placeholder strip. Tabel tetap ditampilkan
  saat data kosong. Panel dropdown Filter/Kolom tanpa padding
  atas-bawah pada container. Warna UI yang terpakai
  hanya primary (plus netral zinc bawaan untuk teks/border);
  secondary/tertiary terdefinisi sebagai token tetapi tidak dipakai di
  UI saat ini.
  Tombol ikon pada footer pagination tidak memakai border. Sidebar
  menampilkan semua menu roadmap beserta icon; menu yang modulnya belum
  dibuat memiliki route placeholder berisi kartu “sedang dalam proses
  development”. Teks UI statis berada di komponen, bukan di
  `messages.ts` (file itu hanya untuk pesan response API).

## 9. Kinerja dan batasan

- Agregasi WS/laporan dilakukan di SQL (`GROUP BY akun, sumber`) dengan indeks
  bab 4; refreshing satu akun ≤1 detik pada volume PRD bab 11.
- Grid buku kas/bank memakai pagination server + render bertahap; tempel-dari-
  Excel diproses di client menjadi baris batch, commit per batch.
- Impor besar berjalan **per chunk dinamis** (<100 baris: 20/chunk;
  100–1000: 200/chunk; >1000: 2000/chunk) dengan flag `batch_impor_id` +
  rollback kompensasi saat gagal (bab 6); tanpa batas ukuran file/baris dan
  tanpa retry. Batch `diproses` yatim (>30 menit) dibersihkan otomatis saat
  batch import berikutnya dimulai (hapus berflag + status `gagal`/alasan
  `orphan`).
- Ekspor per-menu berjalan **per chunk dinamis yang sama** (bab 6): klik Export
  langsung membuka modal berisi header utama + progress bar sesuai baris
  ter-ACK (tanpa wizard/deskripsi), tanpa retry; endpoint list klien/akun
  menerima `pageSize` 1–2000 untuk chunk ekspor (UI grid tetap 10/25/50).
- Tidak ada cache hasil laporan sebelum periode dikunci; setelah dikunci,
  snapshot ekspor disimpan sebagai dokumen arsip.

## 10. Pengujian dan bukti selesai

1. **Unit** — fungsi murni: normalisasi kode akun, tanggal serial, penyusutan
   pro-rata, HPP manufaktur, koreksi fiskal, pajak bulanan, PP 55, PPh OP/Badan.
2. **Golden file** — fixture dari `docs/refs/LK - FINAL.xlsx`:
   masukan = data sumber yang sama (buku kas, buku jual/beli, ADJ, pajak);
   keluaran wajib sama dengan toleransi ±Rp1:
   penjualan komersial **Rp1.495.119.799,99**, HPP **Rp1.154.851.769,97**,
   laba kotor **Rp340.268.030,02**, PPh 4(2) **Rp7.475.599**,
   laba setelah PPh 4(2) **−Rp22.023.594,26**, total ADJ debet = kredit
   **Rp1.918.765.902,10**, NRC seimbang, hutang pajak Desember
   (PPh 21 **Rp2.380.938**, PPh 4(2) **Rp561.049**, PPh 23 **Rp5.884**).
3. **Integrasi impor** — file KK kosong dan LK terisi harus terimpor dengan
   laporan normalisasi yang sama-sama masuk akal (kode float, #REF! dilewati
   dan dilaporkan, bukan crash).
4. **E2E** (fase lanjut) — alur staf: impor mutasi → WS → ADJ templat → terbit NRC/LR.
5. Setiap fitur selesai wajib: lulus `npm run build` + `npm run lint`, dicatat di
   `docs/feat/<fitur>.md` beserta cara verifikasinya, dan file rencananya di
   `docs/plans/` ditandai selesai (lihat `AGENTS.md`).

## 11. Keputusan terbuka

| # | Keputusan | Opsi yang disiapkan TRD |
| --- | --- | --- |
| D-1 | ORM & hosting DB | ✅ Diputuskan 19 Des 2026: PostgreSQL (Neon via `DATABASE_URL`) + Drizzle + drizzle-kit, **bukan Prisma** (query kompleks memakai SQL eksplisit); tanpa Docker. |
| D-2 | Auth provider & model pengguna | ✅ Diputuskan 19 Des 2026: custom login-only cookie + JWT + refresh token (bukan Auth.js), satu tabel `users`, akun via seed — bab 8.1. |
| D-3 | Object storage | MinIO (dev) → S3-compatible (prod) **[putuskan provider]** |
| D-4 | Library grid | Komponen custom vs library grid komersial/OSS **[putuskan sebelum rencana 02]** |
| D-5 | Isi ekspor: nilai saja atau nilai+rumus | Per profil ekspor **[putuskan]** |
| D-6 | PDF | Cetak browser v1 vs generator **[putuskan]** |
| D-7 | Pemisahan data klien: kolom `klien_id` vs skema per klien | Kolom `klien_id` + service filter (dipakai TRD ini) |

## 12. Urutan implementasi

Mengikuti `docs/plans/`:

1. `00-roadmap` — fondasi (DB, auth, struktur folder bab 3).
2. `01-setup-klien-coa` — klien, periode, COA + pemetaan + tarif.
3. `02-buku-kas-bank` — buku kas/bank dan jurnal derivasinya.
4. `03-buku-penjualan-pembelian` — faktur, pembelian, biaya non-mutasi, subledger.
5. `04-neraca-lajur-adj` — WS, drill-down, rekonsiliasi, ADJ bertemplat.
6. `05-aset-tetap-penyusutan` — aset & jurnal penyusutan otomatis.
7. `06-pajak-bulanan-pp55-equalisasi` — pajak bulanan, omzet final, equalisasi.
8. `07-laporan-komersial-fiskal` — NRC/LR + versi pajak + ekspor Excel.
9. `08-spt-tahunan-op-badan` — kalkulator SPT & draft.
10. `09-penyelesaian-layanan-arsip` — checklist `JASA.md`, billing, Coretax/BPE, arsip.
11. `10-tax-planning` — skenario, proyeksi, laporan.
12. `11-impor-ekspor-excel` — pemetaan impor tersimpan & profil ekspor penuh.
13. `12-review-temuan-audit` — pemeriksaan, temuan, kunci, jejak audit.
