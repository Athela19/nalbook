## Dokumentasi proyek — semua mengarah ke `docs/`

Aplikasi nalbook adalah alat internal penyedia jasa penyusunan laporan
keuangan dan pajak untuk banyak klien. File ini hanya penunjuk: **isi
kebenaran produk, teknis, dan data ada di** `docs/`, bukan di sini.

### Urutan baca sebelum bekerja

1. `docs/PRD.md` — kebutuhan produk (FR/BR), cakupan 4 jasa dari  
`docs/refs/JASA.md`, alur kertas kerja dari kedua file Excel.
2. `docs/TRD.md` — arsitektur, stack, mesin perhitungan, impor/ekspor,
keamanan, pengujian, dan keputusan terbuka (bab 11).
3. `docs/ERD.md` — bila pekerjaan menyentuh data/skema.
4. `docs/plans/00-roadmap.md`, lalu file rencana modul yang dikerjakan.
5. Catatan `docs/feat/` terkait (status modul: roadmap di langkah 4).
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
| `docs/feat/README.md` | Daftar catatan & format | Untuk melihat format catatan |
| `docs/feat/<no>-<slug>.md` | Catatan fitur yang **sudah** dibuat & terverifikasi | Setelah fitur selesai |

### Konvensi folder & alur fitur

- `docs/refs/` — semua file referensi aplikasi (`JASA.md`,
`KERTAS KERJA.xlsx`, `LK - FINAL.xlsx`, dan file referensi berikutnya).
**Read-only:** jangan edit file di folder ini. File referensi baru disimpan
di sini dan dicatat di `docs/refs/README.md`. Kebutuhan yang diturunkan
darinya ditulis di PRD/TRD, bukan dengan mengubah file referensi.
- `docs/plans/<no>-<slug>.md` — satu rencana per modul/fitur yang belum
dibuat, mengikuti nomor di roadmap. **Tidak ada fitur tanpa rencana.**
Isi: tujuan, acuan (baris Status), cakupan, kriteria selesai.
- `docs/feat/<no>-<slug>.md` — dibuat **setelah** fitur selesai dan
terverifikasi. Isi: aturan 4.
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

## Development Rules

Aturan berikut wajib dipatuhi dalam setiap proses pengembangan.

### 1. Simplicity & Code Optimization

- Kode sederhana, efisien, mudah dibaca/dipelihara; tanpa overengineering/duplikasi.
- Mengurangi baris lebih utama daripada menambah baris (detail: aturan 7).

### 2. Code Cleanliness

- Dilarang ada komentar dalam kode dalam bentuk apa pun (`//`, `/* */`, JSDoc, komentar JSX). Gunakan nama yang jelas; penjelasan desain ditulis di `docs/`.
- Semua pesan response (API, validasi, dan fallback client) wajib diambil dari `src/lib/messages.ts`. Dilarang menulis teks pesan langsung di route, handler, validasi, komponen, atau file lain; pesan baru ditambahkan ke file itu terlebih dahulu.
- Nama singkat, jelas, konsisten. Tanpa dead code/variabel tak perlu; abstraksi baru: aturan 7.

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
  - Hasil verifikasi (perintah & hasil).
  - Sisa / tindak lanjut.
- Perbarui catatan yang ada; jangan duplikat bila sudah tersedia.

### 5. Documentation Maintenance

- Setiap perubahan kode memeriksa & memperbarui dokumentasi terdampak dalam perubahan yang sama (sinkronisasi: Konvensi di atas).
- Jangan menyatakan selesai sebelum dokumentasi konsisten dengan kode.

### 6. Read Documentation First

- Ikuti "Urutan baca sebelum bekerja" di atas; periksa implementasi yang ada sebelum menulis baru.

### 7. Laziness Protocol — kurangi baris, jangan tambah baris

Prioritas: **diff bersih sekecil mungkin, sebisa mungkin negatif.** Setiap baris baru adalah
utang permanen (dipelihara, di-test, dibaca). Protokol ini mengikat semua pekerjaan kode dan
menjadi pertimbangan pertama saat ada konflik dengan aturan 1–2. Tidak berlaku untuk
mengorbankan kebenaran, keamanan, persetujuan DB (aturan 3 & 8), dokumentasi (4–5), atau
verifikasi (workflow).

Sebelum menulis baris apa pun, naik dari tangga berikut dan berhenti di anak tangga pertama
yang cukup — jangan lanjut ke yang lebih bawah:

1. **Tidak perlu dibuat?** Lewati. Fitur/parameter/flag "untuk nanti" = tidak dibuat.
2. **Sudah ada?** Pakai ulang komponen, fungsi, pola, atau pesan yang ada. Duplikasi = tambah
   baris yang harus dihapus, bukan ditiru.
3. **Bisa bawaan?** Manfaatkan bahasa, stdlib, dan API framework yang sudah dipakai proyek.
4. **Baru tulis yang minimal** di file yang ada, tanpa abstraksi baru.

Aturan keras:

- Utamakan **edit file yang ada** daripada file baru; hapus dulu (dead code, duplikasi,
  wrapper passthrough, boilerplate yang digantikan bawaan) sebelum menambah.
- Dilarang abstraksi untuk satu pemakai: helper/util/factory/interface/type/komponen baru,
  lapisan konfigurasi, opsi, atau flag yang tidak diminta requirement saat ini. Abstraksi
  hanya bila sudah ada ≥2 pemakai nyata, atau tanpa itu kode jadi salah/berulang jelas.
- Kasus hipotetis masa depan tidak menambah baris hari ini; tangani saat kebutuhan nyata muncul.
- Bila baris baru tak terhindarkan, cari penghapusan sepadan di area yang sama (duplikasi/dead
  code yang tersentuh) sehingga diff mendekati nol.
- "Lazy" bukan golfing: jangan memadatkan baris jadi tak terbaca, mengorbankan type safety,
  error handling wajib, aksesibilitas, atau kejelasan nama demi jumlah baris.
- Ragu antara dua pendekatan yang sama-benar? Pilih yang barisnya lebih sedikit. Ragu dengan
  dampak besar/ambigu? Berlaku aturan 3: berhenti dan tanya, jangan menebak.

### 8. Database Change Approval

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

1. Baca dokumentasi terkait ("Urutan baca") dan periksa implementasi yang ada.
2. Pahami requirement; identifikasi bagian yang diubah.
3. Jika terdapat requirement ambigu, dependency baru, atau keputusan teknis yang belum jelas, tanyakan terlebih dahulu.
4. Jika terdapat perubahan database, ajukan rancangan perubahan dan tunggu persetujuan.
5. Implementasikan solusi paling sederhana yang memenuhi requirement, mengikuti Laziness
   Protocol (aturan 7): pakai ulang yang ada, hapus sebelum menambah, diff bersih ≤ 0 bila bisa.
6. Jalankan testing yang relevan dan periksa potensi regresi.
7. Buat atau perbarui dokumentasi di `/docs/feat` dan dokumentasi lain yang terdampak.
8. Lakukan pemeriksaan akhir untuk memastikan kode dan dokumentasi konsisten, termasuk
   `git diff --stat`: tidak ada baris/file/abstraksi baru yang tidak perlu (aturan 7).

## Final Report

Setelah pekerjaan selesai, berikan laporan singkat yang mencakup:

1. **Changes:** Apa saja yang diubah atau ditambahkan.
2. **Files:** Daftar file yang dibuat atau dimodifikasi.
3. **Testing:** Testing yang dijalankan beserta hasilnya.
4. **Documentation:** Dokumentasi yang dibuat atau diperbarui.
5. **Database:** Apakah terdapat perubahan database dan status persetujuannya.
6. **Notes:** Kendala, risiko, atau pekerjaan yang belum diselesaikan.
7. **Lines:** Net baris berubah (`git diff --stat`, insertions − deletions) dan alasan bila
   net positif masih tak terhindarkan (Laziness Protocol, aturan 7).

**Prinsip utama:** Jangan membuat sesuatu yang tidak diminta, jangan menebak requirement, jangan melakukan perubahan database tanpa persetujuan, dan selalu prioritaskan solusi paling sederhana yang memenuhi kebutuhan secara menyeluruh — dengan diff bersih sekecil mungkin: kurang baris lebih baik daripada lebih baris.



## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.





## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.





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
