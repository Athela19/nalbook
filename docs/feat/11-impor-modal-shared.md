# 11 — Modal Impor Shared (chunking + rollback flag)

Tanggal selesai: 20 Desember 2026 · Rencana: `docs/plans/11-impor-ekspor-excel.md`

## Yang dibuat

- Menu **Impor & Ekspor dihapus dari sidebar** (`/impor-ekspor` dan halamannya
  dihapus); impor menjadi modal shared di halaman modulnya.
- Komponen shared `ImportModal` (`src/components/ui/ImportModal.tsx`) dengan
  alur wizard 3 step: **(1) Format & Unggah** (area “Letakkan file di sini atau
  pilih file” dengan tombol Pilih file primary, keterangan kolom wajib
  bertanda * di bawahnya, + unduh template) → **(2) Preview** & validasi per baris →
  **(3) Hasil** — progress chunking dan alert berhasil/gagal tampil sebagai
  modal terpisah di atas preview, teksnya tanpa background), dikonfigurasi per
  jenis dari `IMPORT_DEFINITIONS` (`src/lib/impor.ts`).
- Engine server generik (`src/server/impor/`): `start` membuat `batch_impor`
  berstatus `diproses`, tiap `chunk` (dinamis ikut total data) divalidasi zod lalu di-insert
  dalam satu transaksi per chunk dengan flag `batch_impor_id`, `complete`
  menandai `ter-commit`. Kegagalan memicu `abort` otomatis: hapus semua baris
  berflag itu + batch `gagal` (rollback kompensasi).
- Aktif v1 di **Klien** dan **COA** (modul lain mendaftar definisi + kolom flag
  sendiri saat tabel targetnya dibuat). COA membutuhkan klien terpilih;
  `induk_kode` di-resolve server (induk harus ada/terimpor lebih dulu).

## File / komponen yang berubah

- Baru: `src/components/ui/ImportModal.tsx`, `src/lib/impor.ts`,
  `src/server/impor/{service,validation}.ts`,
  `app/api/impor/[jenis]/template/route.ts`,
  `app/api/impor/[jenis]/[aksi]/route.ts`, `tests/impor.test.ts`,
  migration `drizzle/0002_ordinary_eternals.sql`.
- Ubah: `AppSidebar` (menu dihapus), `Modal` (prop `wide`), modal stub import
  di `KlienList`/`CoaList` diganti `ImportModal`, `src/lib/messages.ts`
  (kunci `IMPOR_*`), skema DB (`batch_impor` + `batch_impor_id` di
  `klien`/`akun`), `package.json` (+`xlsx`, +`exceljs` sesuai TRD 3.2).
- Hapus: `app/(protected)/impor-ekspor/page.tsx`.

## Keputusan teknis

- **Chunking dinamis, insert langsung per chunk** (<100 baris: 20/chunk; 100–1000: 200/chunk; >1000: 2000/chunk; bukan staging +
  commit akhir): sesuai pilihan pemilik — flag `batch_impor_id` dipakai untuk
  rollback kompensasi (`DELETE WHERE batch_impor_id = flag`) bila gagal di
  tengah. Konsekuensi: baris chunk awal terlihat selama proses; browser mati
  di tengah dapat meninggalkan batch `diproses` yatim — ditangani sweeper:
  start batch berikutnya membersihkan batch `diproses` >30 menit (hapus
  berflag, status `gagal`, alasan `orphan`). Tanpa retry chunk.
- Parse file di client (SheetJS, `xlsx`), template dibuat server (ExcelJS).
  Validasi server tetap otoritatif (zod per jenis: `klienSchema`/`akunSchema`).
- Normalisasi di preview: kode akun float → teks 2 desimal (FR-05), tanggal
  serial Excel → ISO, angka format Indonesia, baris kosong dilewati.
- Tanpa batas ukuran file/baris; hanya sheet pertama; header harus
  sama persis dengan template (pemetaan kolom tersimpan belum dibuat).

## Endpoint

- `GET /api/impor/[jenis]/template` — unduh `.xlsx` (header saja; kolom wajib bertanda `*`, tanpa baris contoh).
- `POST /api/impor/[jenis]/start|chunk|abort|complete` — siklus batch.

## Perubahan database

Disetujui pemilik sebelum implementasi: tabel baru `batch_impor` dan kolom
flag `batch_impor_id` (FK, `onDelete set null`) pada `klien` dan `akun`;
migration `0002` dibuat dengan drizzle-kit dan berhasil di-apply.

## Cara verifikasi

- `npm run test` — 19 passed (5 baru: normalisasi kode float, angka ID,
  tanggal serial, pemetaan baris/preview).
- `npm run lint` & `npm run build` — hijau; route impor muncul di output build.
- Integrasi DB nyata (script tsx sekali jalan, data uji dibersihkan):
  chunk-1 sukses → chunk-2 NPWP duplikat ditolak `duplicate` → abort menghapus
  baris chunk-1 via flag (sisa 0, batch `gagal`); jalur sukses: chunk →
  `complete` (count 1, `ter-commit`). Bug sempat ditemukan & diperbaiki:
  error unik dibungkus Drizzle di `cause`, deteksi `23505` kini menelusuri
  rantai cause.
- Manual: unduh template di modal Klien/COA → isi → preview → impor.

## Sisa / tindak lanjut

- Importer per jenis modul 02+ (transaksi buku, faktur penjualan, pembelian,
  ADJ, aset, pajak) + kolom flag pada tabel targetnya masing-masing.
- Pemetaan kolom tersimpan per klien (TRD bab 6 butir 2) dan deteksi jenis
  file dari beberapa sheet referensi (KK/LK).
- Uji file multi-chunk >1000 baris (chunk 2000) end-to-end di UI
  end-to-end di UI.
- Ekspor profil penuh (`kertas-kerja`/`lk-final`) tetap modul 11 lanjutan,
  dipicu dari menu Laporan — bukan sidebar.
