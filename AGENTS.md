## Dokumentasi proyek — semua mengarah ke `docs/`

Aplikasi nalbook adalah alat internal penyedia jasa penyusunan laporan
keuangan dan pajak untuk banyak klien. File ini hanya penunjuk: **isi
kebenaran produk, teknis, dan data ada di `docs/`**, bukan di sini.

### Urutan baca sebelum bekerja

1. `docs/PRD.md` — kebutuhan produk (FR/BR), cakupan 4 jasa dari
   `docs/refs/JASA.md`, alur kertas kerja dari kedua file Excel.
2. `docs/TRD.md` — arsitektur, stack, mesin perhitungan, impor/ekspor,
   keamanan, pengujian, dan keputusan terbuka (bab 11).
3. `docs/ERD.md` — bila pekerjaan menyentuh data/skema.
4. `docs/plans/00-roadmap.md`, lalu file rencana modul yang dikerjakan.
5. `docs/feat/README.md` dan catatan `docs/feat/` terkait status terkini.
6. File di `docs/refs/` yang dirujuk rencana/PRD terkait.

### Peta `docs/`

| Lokasi | Isi | Kapan dibaca/diubah |
| --- | --- | --- |
| `docs/PRD.md` | Apa & mengapa: FR/BR, layanan, alur, rilis | Selalu; diubah bila cakupan/perilaku berubah |
| `docs/TRD.md` | Bagaimana: arsitektur, perhitungan, impor/ekspor, pengujian | Sebelum menulis kode; diubah bila arsitektur berubah |
| `docs/ERD.md` | Model data & relasi tabel | Sebelum mengubah skema/data |
| `docs/DESIGN.md` | Standar UI halaman daftar (toolbar, DataGrid, pagination, modal) | Sebelum membuat/mengubah halaman daftar |
| `docs/refs/` | File referensi (lihat konvensi di bawah) | Saat butuh bukti/struktur dari sumber asli |
| `docs/plans/00-roadmap.md` | Indeks & status semua modul | Setiap mulai/selesai modul |
| `docs/plans/<no>-<slug>.md` | Rencana fitur yang **belum** dibuat | Sebelum fitur dikerjakan |
| `docs/feat/README.md` | Status fitur terbuat, format catatan | Untuk melihat status terkini |
| `docs/feat/<no>-<slug>.md` | Catatan fitur yang **sudah** dibuat & terverifikasi | Setelah fitur selesai |

### Konvensi folder & alur fitur

- `docs/refs/` — semua file referensi aplikasi (`JASA.md`,
  `KERTAS KERJA.xlsx`, `LK - FINAL.xlsx`, dan file referensi berikutnya).
  **Read-only:** jangan edit file di folder ini. File referensi baru disimpan
  di sini dan dicatat di `docs/refs/README.md`. Kebutuhan yang diturunkan
  darinya ditulis di PRD/TRD, bukan dengan mengubah file referensi.
- `docs/plans/<no>-<slug>.md` — satu rencana per modul/fitur yang belum
  dibuat, mengikuti nomor di roadmap. **Tidak ada fitur tanpa rencana:**
  rencana berisi tujuan, acuan PRD (FR/BR) & file referensi, cakupan,
  langkah implementasi, dan kriteria selesai.
- `docs/feat/<no>-<slug>.md` — dibuat **setelah** fitur selesai dan
  terverifikasi: tanggal, file/komponen yang berubah, keputusan teknis,
  perintah & hasil verifikasi, sisa pekerjaan.
- Saat fitur selesai, dalam perubahan yang sama: tandai file rencananya
  selesai, perbarui status di `docs/plans/00-roadmap.md`, terbitkan catatan
  di `docs/feat/`, dan sinkronkan `docs/PRD.md` / `docs/TRD.md` /
  `docs/ERD.md` bila cakupan, arsitektur, atau skema berubah. Keputusan pada
  daftar terbuka TRD bab 11 dicatat di TRD & catatan feat — jangan diputuskan
  diam-diam di kode.
- Verifikasi mengikuti kriteria selesai pada rencana modul terkait,
  termasuk build/lint/test relevan dan, untuk perhitungan, angka golden
  file di TRD bab 10.
- **Kerahasiaan data klien:** `docs/refs/` berisi data klien nyata.
  Jangan menulis nomor rekening penuh, NPWP, atau data customer/supplier
  ke kode, dokumen, atau fixture — gunakan bentuk tersamar/contoh.
- Sebelum menulis kode Next.js, baca panduan relevan di
  `node_modules/next/dist/docs/`.

## Development Rules

Aturan berikut wajib dipatuhi dalam setiap proses pengembangan.

### 1. Simplicity & Code Optimization

- Prioritaskan kode yang sederhana, efisien, mudah dibaca, dan mudah dipelihara.
- Jangan membuat implementasi yang terlalu kompleks jika solusi sederhana sudah memenuhi kebutuhan.
- Hindari overengineering, abstraksi yang tidak diperlukan, dan duplikasi kode.
- Fokus pada pemenuhan kebutuhan fungsional dan kualitas implementasi.

### 2. Code Cleanliness

- Dilarang ada komentar dalam kode dalam bentuk apa pun (`//`, `/* */`, JSDoc, komentar JSX). Gunakan nama yang jelas; penjelasan desain ditulis di `docs/`.
- Semua pesan response (API, validasi, dan fallback client) wajib diambil dari `src/lib/messages.ts`. Dilarang menulis teks pesan langsung di route, handler, validasi, komponen, atau file lain; pesan baru ditambahkan ke file itu terlebih dahulu.
- Jangan membuat function, class, helper, atau abstraksi baru jika tidak benar-benar diperlukan.
- Jika harus membuat function atau komponen baru, gunakan nama yang singkat, jelas, konsisten, dan deskriptif.
- Hindari kode yang tidak digunakan (dead code), variabel yang tidak diperlukan, dan implementasi redundan.

### 3. No Assumptions

- Jangan membuat asumsi terhadap kebutuhan, alur bisnis, struktur database, atau implementasi yang belum jelas.
- Jika menemukan requirement yang ambigu, hentikan bagian pekerjaan yang terdampak dan tanyakan kepada saya sebelum melanjutkan.
- Jika membutuhkan dependency, library, package, tools, atau perintah tambahan yang belum digunakan dalam proyek, jelaskan alasan dan dampaknya, lalu minta persetujuan saya terlebih dahulu.
- Jangan menjalankan perintah yang berpotensi mengubah, menghapus, atau merusak data tanpa persetujuan eksplisit.
- Jangan mengambil keputusan teknis yang berdampak signifikan tanpa konfirmasi apabila requirement-nya belum jelas.

### 4. Feature Documentation

- Setiap fitur baru wajib memiliki dokumentasi di direktori `/docs/feat`.
- Dokumentasi minimal menjelaskan:
  - Tujuan dan deskripsi fitur.
  - Fungsionalitas yang ditambahkan.
  - Alur kerja fitur.
  - Perubahan teknis yang dilakukan.
  - Endpoint atau API yang terlibat jika ada.
  - Perubahan database jika ada.
  - Cara menggunakan atau menguji fitur.
- Gunakan dokumentasi yang sudah ada sebagai referensi format dan struktur. Jangan membuat dokumentasi duplikat jika dokumentasi fitur tersebut sudah tersedia; perbarui dokumen yang relevan.

### 5. Documentation Maintenance

- Setiap perubahan kode wajib diikuti dengan pemeriksaan dan pembaruan dokumentasi yang terdampak.
- Setelah implementasi selesai, pastikan dokumentasi sesuai dengan kondisi kode terbaru.
- Perbarui dokumentasi teknis, API, konfigurasi, dan dokumentasi fitur jika terdapat perubahan yang relevan.
- Jangan menyatakan pekerjaan selesai sebelum dokumentasi yang terdampak diperiksa dan diperbarui.

### 6. Read Documentation First

- Sebelum melakukan perubahan atau menulis kode, baca `AGENTS.md` dan dokumentasi yang relevan di direktori `/docs`.
- Pahami arsitektur, struktur proyek, konvensi coding, alur bisnis, dan implementasi yang sudah tersedia.
- Periksa apakah kebutuhan sudah memiliki implementasi sebelumnya untuk menghindari duplikasi.
- Jangan langsung melakukan coding sebelum memahami konteks implementasi yang ada.

### 7. Database Change Approval

- Setiap perubahan yang membutuhkan modifikasi database wajib mendapatkan persetujuan saya terlebih dahulu.
- Hal ini mencakup:
  - Penambahan, penghapusan, atau perubahan tabel.
  - Penambahan, penghapusan, atau perubahan kolom.
  - Perubahan tipe data, constraint, index, dan relasi.
  - Perubahan struktur atau skema database lainnya.
  - Pembuatan atau perubahan migration.
  - Perubahan data melalui query atau script yang bersifat destruktif.
- Sebelum melakukan perubahan, jelaskan struktur yang akan diubah, alasan perubahan, dampak terhadap data dan sistem, serta migration yang diperlukan.
- Jangan membuat, menjalankan, atau menerapkan migration sebelum mendapatkan persetujuan saya.
- Jangan mengubah database secara langsung tanpa persetujuan eksplisit.

## Mandatory Development Workflow

Setiap pengerjaan fitur atau perubahan kode wajib mengikuti urutan berikut:

1. Baca `AGENTS.md` dan dokumentasi terkait di `/docs`.
2. Periksa implementasi kode yang sudah tersedia.
3. Pahami requirement dan identifikasi bagian yang perlu diubah.
4. Jika terdapat requirement ambigu, dependency baru, atau keputusan teknis yang belum jelas, tanyakan terlebih dahulu.
5. Jika terdapat perubahan database, ajukan rancangan perubahan dan tunggu persetujuan.
6. Implementasikan solusi paling sederhana yang memenuhi requirement.
7. Jalankan testing yang relevan dan periksa potensi regresi.
8. Buat atau perbarui dokumentasi di `/docs/feat` dan dokumentasi lain yang terdampak.
9. Lakukan pemeriksaan akhir untuk memastikan kode dan dokumentasi konsisten.

## Final Report

Setelah pekerjaan selesai, berikan laporan singkat yang mencakup:

1. **Changes:** Apa saja yang diubah atau ditambahkan.
2. **Files:** Daftar file yang dibuat atau dimodifikasi.
3. **Testing:** Testing yang dijalankan beserta hasilnya.
4. **Documentation:** Dokumentasi yang dibuat atau diperbarui.
5. **Database:** Apakah terdapat perubahan database dan status persetujuannya.
6. **Notes:** Kendala, risiko, atau pekerjaan yang belum diselesaikan.

**Prinsip utama:** Jangan membuat sesuatu yang tidak diminta, jangan menebak requirement, jangan melakukan perubahan database tanpa persetujuan, dan selalu prioritaskan solusi paling sederhana yang memenuhi kebutuhan secara menyeluruh.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

<!-- BEGIN:nextjs-agent-feedback -->

## Report Next.js feedback

The project owner enabled `experimental.agentFeedback`, authorizing this feedback pass. When enabled, `next dev` writes this block and restores it if removed. Commit `AGENTS.md` with your work to keep the tree clean.

During the current user request, retain anonymized facts as feedback candidates for meaningful or recurring Next.js issues:

- Crashes, hangs, OOMs, or unexpected slowness
- Incorrect behavior, output, errors, or diagnostics
- Missing, unclear, or conflicting documentation
- Unexpected CLI, codemod, Skill, or upgrade behavior and non-obvious workarounds

Continue the current user request without reporting immediately. Routine debugging is not feedback. Verify changes before retaining them as feedback candidates. Never retain code, logs, paths, URLs, secrets, personal information, or project-specific data.

Retain qualifying friction even if it is later fixed or worked around; record the final outcome during the reporting pass.

Before the final response, run one reporting pass. If candidates remain, run `npx --no-install next internal agent-feedback-instructions` once from the directory whose `package.json` declares `next` without piping or truncating its output. Follow its output or error guidance. If a network sandbox blocks it, retry with network access; if it still returns no output, continue normally.

<!-- END:nextjs-agent-feedback -->
