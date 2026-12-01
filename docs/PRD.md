# **PRD — Tax & Accounting Management System**

Product Requirements Document

Internal Software

Version 1.0

Draft

Kita akan mengembangkan sistem ini sebagai **platform internal untuk kantor konsultan pajak**, bukan aplikasi SaaS yang dijual langsung kepada banyak perusahaan.

Perubahan ini cukup signifikan terhadap rancangan sebelumnya. Sistem akan digunakan oleh tim konsultan untuk menangani banyak klien, banyak perusahaan, dan berbagai periode pajak melalui satu aplikasi terpusat.

Akuntansi dan perpajakan tetap terintegrasi penuh.

Nama aplikasi adalah **nalbook**.

# **nalbook**

Integrated Tax & Accounting Management System

[SteuerSync — Lokale KI für Ihre Steuerkanzlei](https://images.openai.com/static-rsc-4/917fCTGJu0cTxuUOiC9cNZlSWf_i3P_Y-a4FJ-9NdCRZFzPf6kQjIMcCSfDOncDVZi0KD78xOQRytB2Ll3e1DrRmksyfBDAju7js7Krp_zWGmvaWvmZmX7W0ZE_WE_6RfonFWEJYBbvGXY7js_QWiY7HsMO_zXdXUV8ofurT8-E?purpose=inline)

[steuersync.de](https://www.steuersync.de/?utm_source=chatgpt.com)

**Product positioning**

Satu platform internal bagi kantor konsultan pajak untuk mengelola data keuangan klien, pembukuan, kewajiban perpajakan, rekonsiliasi fiskal, dokumen, dan proses kepatuhan pajak secara terintegrasi.

## **1. Product overview**

### **1.1 Product vision**

Membangun sistem terpusat yang memungkinkan kantor konsultan pajak mengelola seluruh aktivitas akuntansi dan perpajakan klien secara sistematis, akurat, transparan, dan dapat diaudit.

### **1.2 Problem statement**

Dalam operasional kantor konsultan pajak, beberapa permasalahan yang ingin diselesaikan:

1. Data keuangan klien tersebar di berbagai spreadsheet, dokumen, dan aplikasi.
2. Pencatatan transaksi dan penghitungan pajak dilakukan melalui proses terpisah.
3. Konsultan kesulitan melacak status pekerjaan masing-masing klien.
4. Rekonsiliasi laporan komersial dan fiskal memerlukan pekerjaan manual.
5. Dokumen perpajakan sulit ditelusuri berdasarkan perusahaan dan periode.
6. Perhitungan pajak berisiko tidak konsisten ketika aturan berubah.
7. Proses review, persetujuan, dan pelaporan tidak memiliki audit trail yang terpusat.

### **1.3 Product objectives**

| Objective      | Hasil yang diharapkan                            |
| -------------- | ------------------------------------------------ |
| Centralization | Semua data klien terpusat                        |
| Automation     | Mengurangi perhitungan dan input manual          |
| Accuracy       | Perhitungan berdasarkan aturan yang terversi     |
| Traceability   | Angka pajak dapat ditelusuri ke transaksi sumber |
| Compliance     | Memantau kewajiban dan status pelaporan          |
| Productivity   | Memudahkan pembagian pekerjaan konsultan         |
| Accountability | Semua aktivitas memiliki riwayat                 |

### **1.4 Batasan produk**

Produk ini ditujukan untuk operasional internal kantor konsultan pajak.

Konsekuensinya:

- Tidak memerlukan sistem registrasi tenant publik.
- Tidak memerlukan billing subscription SaaS.
- Tidak memerlukan tenant onboarding mandiri.
- Tetap harus mendukung banyak klien dan banyak perusahaan.
- Klien **dapat** mengakses portal terbatas untuk melihat laporan dan mengunggah dokumen sesuai haknya.
- Administrasi, review, dan pengendalian tetap berada di tangan kantor konsultan.

**Terminologi penting:**

| Istilah      | Definisi                                                   |
| ------------ | ---------------------------------------------------------- |
| Organization | Kantor konsultan pajak pemilik aplikasi                    |
| Client       | Individu atau badan usaha yang menggunakan jasa konsultasi |
| Company      | Entitas wajib pajak yang dikelola                          |
| Branch       | Cabang atau unit operasional perusahaan                    |
| Engagement   | Penugasan jasa konsultasi untuk suatu klien                |
| Tax Period   | Masa atau tahun pajak                                      |
| Consultant   | Staf yang menangani pekerjaan klien                        |

Satu client dapat memiliki beberapa company. Satu company dapat memiliki beberapa branch. Satu company dapat memiliki beberapa engagement berdasarkan jenis jasa yang diberikan.

## **2. User roles & permissions**

Sistem akan menggunakan Role-Based Access Control (RBAC), dilengkapi pembatasan akses berdasarkan penugasan klien.

| Role               | Tanggung jawab                               |
| ------------------ | -------------------------------------------- |
| Super Admin        | Pengelolaan sistem dan konfigurasi global    |
| Director / Partner | Pengawasan seluruh pekerjaan dan persetujuan |
| Tax Manager        | Pengelolaan klien dan pembagian pekerjaan    |
| Tax Consultant     | Penghitungan dan pengelolaan pajak           |
| Accounting Staff   | Input transaksi dan pembukuan                |
| Reviewer           | Pemeriksaan dan validasi hasil               |
| Finance Staff      | Pembayaran dan administrasi keuangan kantor  |
| Auditor            | Akses baca untuk pemeriksaan                 |

### **2.1 Permission model**

Jangan hanya menggunakan role untuk menentukan akses.

Kita membutuhkan tiga lapisan:

1. **Role Permission:** apakah pengguna boleh membuat, membaca, memperbarui, atau menyetujui data.
2. **Client Assignment:** klien mana yang boleh diakses pengguna.
3. **Data Scope:** apakah akses berlaku untuk seluruh perusahaan, cabang, atau periode tertentu.

Contohnya, seorang Tax Consultant dapat memiliki permission untuk mengelola PPh 23, tetapi hanya untuk klien yang ditugaskan kepadanya.

### **2.2 Approval workflow — SPT Tahunan Orang Pribadi**

Seluruh aktivitas SPT Tahunan dilakukan oleh staff/konsultan di dalam aplikasi. Client **tidak memiliki akun login**, tidak mengisi formulir, dan tidak mengoperasikan fitur apa pun di sistem. Client hanya memberikan informasi dan dokumen kepada staff, serta memberikan konfirmasi hasil penyusunan melalui kanal komunikasi di luar aplikasi (misalnya WhatsApp atau email).

**1. Draft**

Staff memilih client dan tahun pajak, lalu membuat draft SPT Tahunan Orang Pribadi. Sistem menghasilkan nomor referensi internal dan mencatat staff yang bertanggung jawab.

**2. Pengumpulan Dokumen**

Staff mengunggah dokumen yang diterima dari client ke Document Management (bukti potong, informasi penghasilan, harta, utang, dan lain-lain). Sistem mencatat jenis dokumen, tahun pajak, tanggal penerimaan, dan staff yang mengunggah.

**3. Validasi Kelengkapan Dokumen**

Staff memeriksa kelengkapan informasi dan konsistensi dokumen. Jika ada kekurangan, staff menghubungi client untuk melengkapi atau memberikan klarifikasi.

**4. Input Data Perpajakan**

Staff menginput data wajib pajak, penghasilan, bukti potong, kredit pajak, harta, dan utang ke dalam draft SPT.

**5. Perhitungan Pajak**

Sistem menghitung pajak berdasarkan Tax Engine dan ketentuan perpajakan yang berlaku untuk tahun pajak tersebut. Hasil disimpan sebagai kalkulasi sementara.

**6. Pemeriksaan oleh Staff**

Staff membandingkan data di sistem dengan dokumen asli. Jika ada kesalahan, staff melakukan koreksi dan menjalankan ulang perhitungan.

**7. Review dan Persetujuan Supervisor**

Supervisor memeriksa kelengkapan data, dokumen pendukung, klasifikasi penghasilan, dan hasil perhitungan. Jika perlu revisi, SPT dikembalikan kepada staff. Jika disetujui, status berubah menjadi menunggu konfirmasi client.

**8. Konfirmasi Hasil ke Client**

Staff menyampaikan ringkasan hasil penyusunan kepada client di luar aplikasi. Setelah client memberikan konfirmasi atau persetujuan, staff mencatat bukti konfirmasi tersebut ke dalam aplikasi.

**9. Pelaporan ke DJP**

Staff yang berwenang melakukan pelaporan melalui kanal resmi DJP. Sistem mencatat bahwa pelaporan sedang diproses. Jika berhasil, **Bukti Penerimaan Elektronik (BPE)** atau bukti penerimaan resmi disimpan di sistem. Sistem tidak boleh mengubah status menjadi berhasil dilaporkan sebelum bukti penerimaan valid tersimpan.

**10. Pengarsipan dan Selesai**

SPT final, BPE, dokumen pendukung, hasil perhitungan, bukti konfirmasi client, dan riwayat pemeriksaan diarsipkan. Status SPT diubah menjadi `Completed`.

Status `Rejected` dan `Revision Required` juga harus tersedia sebagai transisi workflow.

Tidak boleh ada satu pengguna yang menyusun, menyetujui, dan menandai pelaporan selesai tanpa kontrol pemisahan tugas apabila kebijakan kantor mensyaratkannya.

## **3. Functional requirements**

Saya membagi kebutuhan fungsional menjadi 12 modul.

### **FR-01 — Client Management**

Mengelola identitas dan portofolio klien.

Fitur:

- Membuat, mengubah, dan mengarsipkan klien.
- Mengelola identitas wajib pajak.
- Mengelola NPWP dan NIK sesuai konteks yang berlaku.
- Mengelola status PKP.
- Mengelola alamat dan kontak.
- Mengelola beberapa perusahaan dalam satu klien.
- Menyimpan riwayat perubahan data.
- Menentukan konsultan yang bertanggung jawab.

Data klien minimal:

- Client code.
- Client type: Individual / Corporate.
- Nama atau nama badan.
- NPWP/NIK sesuai kebutuhan.
- Alamat.
- Contact person.
- Status aktif.
- Assigned consultant.

### **FR-02 — Engagement Management**

Mengelola kontrak atau penugasan pekerjaan konsultasi.

Jenis engagement:

- Monthly Tax Compliance.
- Annual Tax Compliance.
- Accounting Services.
- Tax Advisory.
- Tax Review.
- Tax Audit Assistance.

Fitur:

- Membuat engagement.
- Menentukan ruang lingkup jasa.
- Menentukan perusahaan yang ditangani.
- Menentukan periode layanan.
- Menentukan PIC.
- Menentukan deadline.
- Memantau progress pekerjaan.

Contoh: PT ABC menggunakan jasa pembukuan dan pelaporan PPh 21, PPh 23, serta PPN setiap bulan.

Sistem akan menghasilkan pekerjaan berdasarkan engagement tersebut.

### **FR-03 — Accounting Management**

Ini menjadi sumber utama data transaksi.

| Submodul             | Fitur                      |
| -------------------- | -------------------------- |
| Chart of Accounts    | Pengelolaan akun           |
| Journal Entry        | Jurnal manual dan otomatis |
| General Ledger       | Buku besar                 |
| Cash & Bank          | Kas dan rekening bank      |
| Accounts Receivable  | Piutang                    |
| Accounts Payable     | Utang                      |
| Sales                | Penjualan                  |
| Purchase             | Pembelian                  |
| Expense              | Pengeluaran                |
| Fixed Assets         | Aset tetap                 |
| Trial Balance        | Neraca saldo               |
| Financial Statements | Laporan keuangan           |

Persyaratan penting:

- Double-entry bookkeeping.
- Jurnal debit dan kredit harus seimbang.
- Posting transaksi secara atomik.
- Periode akuntansi dapat dikunci.
- Jurnal posted tidak dapat dihapus langsung.
- Koreksi dilakukan melalui reversal atau adjustment.
- Setiap jurnal otomatis memiliki referensi sumber.

### **FR-04 — Tax Engine**

Mesin perhitungan pajak merupakan domain bisnis tersendiri.

Jenis pajak yang didukung sebagai target pengembangan:

| Pajak    | Fitur                              |
| -------- | ---------------------------------- |
| PPh 21   | Perhitungan dan bukti potong       |
| PPh 22   | Pemungutan                         |
| PPh 23   | Pemotongan                         |
| PPh 25   | Angsuran                           |
| PPh 26   | Pemotongan wajib pajak luar negeri |
| PPh 4(2) | Pajak penghasilan final            |
| PPh 29   | Perhitungan kekurangan pembayaran  |
| PPN      | Pajak keluaran dan masukan         |

Setiap aturan harus memiliki:

- Tax type.
- Tax object.
- Tax base.
- Tax rate.
- Calculation method.
- Applicable conditions.
- Effective date.
- Expiration date.
- Legal reference.
- Version.
- Validation rules.

**Aturan penting:** hasil kalkulasi harus menyimpan snapshot input, output, versi aturan, dan waktu kalkulasi. Perubahan tarif di masa depan tidak boleh mengubah hasil perhitungan yang telah disetujui.

### **FR-05 — PPN Management**

Fitur:

- Pajak keluaran.
- Pajak masukan.
- Faktur pajak.
- Retur faktur.
- Pembatalan.
- Koreksi.
- Kredit pajak masukan.
- Rekapitulasi PPN.
- Persiapan SPT Masa PPN.

Sistem harus membedakan faktur yang sudah diterbitkan, diterima, dibatalkan, dan dikoreksi.

### **FR-06 — PPh Management**

Fitur:

- Pengelolaan objek pemotongan.
- Pengelolaan tarif.
- Perhitungan pajak.
- Bukti potong.
- Bukti pembayaran.
- Rekapitulasi per masa pajak.
- Monitoring status pembayaran.
- Persiapan data SPT.

Untuk PPh 21, perlu dukungan data pegawai, komponen penghasilan, status PTKP, metode penghitungan, dan parameter pajak sesuai periode yang berlaku.

### **FR-07 — Fiscal Reconciliation**

Fitur:

- Rekonsiliasi laba komersial dan fiskal.
- Koreksi fiskal positif.
- Koreksi fiskal negatif.
- Pengelolaan perbedaan temporer dan permanen.
- Pengelolaan kompensasi kerugian fiskal.
- Perhitungan penghasilan kena pajak.
- Dokumentasi dasar koreksi.
- Riwayat perubahan rekonsiliasi.

Setiap adjustment harus dapat dihubungkan dengan akun, transaksi, periode, alasan, dan referensi ketentuan perpajakan.

### **FR-08 — Tax Document Management**

Menyimpan:

- Faktur pajak.
- Bukti potong.
- Bukti pembayaran.
- Invoice.
- Bukti transfer.
- SPT.
- Dokumen pendukung.
- Surat dari DJP.
- Dokumen pemeriksaan pajak.

Fitur tambahan:

- Upload file.
- Kategorisasi dokumen.
- Pencarian.
- Versioning.
- Metadata.
- Document access control.
- Relasi ke transaksi dan periode pajak.

### **FR-09 — Tax Reporting**

Jenis laporan:

- SPT Masa PPh.
- SPT Masa PPN.
- SPT Tahunan Badan.
- SPT Tahunan Orang Pribadi.
- Rekapitulasi PPh.
- Rekapitulasi PPN.
- Rekonsiliasi fiskal.
- Tax Position Report.
- Tax Payment Report.

Status pelaporan:

`Draft → Prepared → Reviewed → Approved → Submitted → Accepted / Rejected`

Jangan menganggap `Submitted` sama dengan `Accepted`. Keduanya harus memiliki status dan bukti yang berbeda.

### **FR-10 — DJP Coretax Integration**

Fitur target:

- Generate dokumen dengan format yang didukung.
- Import dan export data.
- Validasi data sebelum pengiriman.
- Integrasi dengan PJAP yang memiliki otorisasi.
- Tracking proses pengiriman.
- Penyimpanan nomor referensi.
- Penyimpanan bukti penerimaan.
- Sinkronisasi status jika mekanisme resmi tersedia.

Integrasi harus menggunakan adapter sehingga perubahan mekanisme DJP tidak mengharuskan perubahan seluruh modul perpajakan.

### **FR-11 — Tax Calendar & Task Management**

Fitur:

- Kalender masa pajak.
- Deadline pembayaran.
- Deadline pelaporan.
- Reminder.
- Assign task.
- Task priority.
- Task status.
- Overdue notification.
- Workload consultant.

Tanggal jatuh tempo harus berasal dari konfigurasi aturan yang tervalidasi, bukan hardcode kalender.

### **FR-12 — Audit & Administration**

Fitur:

- Audit log.
- Login history.
- Approval history.
- Document history.
- User management.
- Role management.
- Permission management.
- Company configuration.
- Tax configuration.
- Backup and recovery.

# **4. Business Requirements Document (BRD)**

Bagian ini menjelaskan aturan operasional bisnis yang harus dipatuhi aplikasi. Ini berbeda dari Functional Requirements: FR menjelaskan kemampuan sistem, sedangkan BR menjelaskan aturan bisnis yang tidak boleh dilanggar.

## **4.1 Business rules**

| ID     | Business rule                                                                                                     |
| ------ | ----------------------------------------------------------------------------------------------------------------- |
| BR-001 | Setiap klien harus memiliki identitas unik dalam organisasi.                                                      |
| BR-002 | Satu klien dapat memiliki beberapa perusahaan.                                                                    |
| BR-003 | Setiap perusahaan memiliki konfigurasi akuntansi dan perpajakan sendiri.                                          |
| BR-004 | Setiap transaksi akuntansi harus memiliki perusahaan dan periode.                                                 |
| BR-005 | Jurnal posted harus memiliki total debit sama dengan total kredit.                                                |
| BR-006 | Jurnal yang sudah posted tidak boleh dihapus langsung.                                                            |
| BR-007 | Transaksi pajak harus mengacu pada aturan yang berlaku untuk periodenya.                                          |
| BR-008 | Hasil perhitungan pajak harus menyimpan versi aturan yang digunakan.                                              |
| BR-009 | Setiap kewajiban pajak harus terhubung dengan periode pajak.                                                      |
| BR-010 | Setiap laporan pajak harus melalui proses validasi dan review.                                                    |
| BR-011 | Hasil pelaporan harus memiliki bukti atau referensi pengiriman.                                                   |
| BR-012 | Setiap perubahan data penting harus tercatat dalam audit log.                                                     |
| BR-013 | Pengguna hanya boleh mengakses klien sesuai kewenangannya.                                                        |
| BR-014 | Periode yang sudah ditutup tidak dapat menerima transaksi biasa tanpa proses pembukaan kembali yang terotorisasi. |
| BR-015 | Perubahan aturan pajak tidak boleh mengubah hasil kalkulasi historis secara otomatis.                             |

## **4.2 Business process**

Kita perlu mendefinisikan beberapa alur bisnis utama.

**Process A — Onboarding klien**

```
Create Client
    |
    v
Register Tax Identity
    |
    v
Register Company
    |
    v
Configure Accounting
    |
    v
Configure Tax Profile
    |
    v
Create Engagement
    |
    v
Assign Consultant
    |
    v
Client Ready
```

**Process B — Pengolahan transaksi**

```
Create Transaction
    |
    v
Classify Accounting Account
    |
    v
Classify Tax Object
    |
    v
Calculate Tax
    |
    v
Generate Journal
    |
    v
Validate Transaction
    |
    v
Post Transaction
    |
    v
Update Ledger & Tax Records
```

**Process C — Pelaporan SPT Tahunan (SPT OP / Badan)**

```
Select Client & Tax Period
    |
    v
Gather Documents from Client (via WhatsApp/Email)
    |
    v
Staff Inputs Tax Data into Draft SPT
    |
    v
System Calculates PPh & Tax Obligations via Tax Engine
    |
    v
Staff Validates Against Source Documents
    |
    v
Review by Supervisor → Internal Approval
    |
    v
Staff Sends Ringkasan to Client (out-of-app channel)
    |
    v
Client Confirms / Rejects via Out-of-App App
    |
    v
Staff Submits through Authorized Channel (JDP/DJP)
    |
    v
System Generates BPE (Bukti Penerimaan Elektronik) & Stores Evidence
    |
    v
Status → Submitted → Accepted / Rejected
Close Tax Period
```

Catatan: proses posting transaksi dan pembentukan kewajiban pajak harus dikerjakan dalam satu batas konsistensi yang jelas. Untuk proses eksternal, gunakan **transactional outbox** agar transaksi internal tidak bergantung pada ketersediaan layanan DJP.

Proses ini dilakukan oleh **staff/konsultan**, bukan client. Client hanya memberikan dokumen dan konfirmasi di luar sistem.

## **4.3 Business scenarios**

| Scenario        | Input             | Expected result                               |
| --------------- | ----------------- | --------------------------------------------- |
| Penjualan       | Invoice penjualan | Jurnal pendapatan dan data PPN keluaran       |
| Pembelian       | Invoice supplier  | Jurnal pembelian dan data pajak masukan       |
| Pembayaran jasa | Invoice jasa      | Perhitungan PPh terkait jika memenuhi objek   |
| Penggajian      | Payroll           | Jurnal gaji dan perhitungan PPh 21            |
| Akhir bulan     | Seluruh transaksi | Rekapitulasi kewajiban pajak                  |
| Akhir tahun     | Laporan keuangan  | Rekonsiliasi fiskal dan persiapan SPT Tahunan |

Tidak semua transaksi otomatis menjadi objek pajak. Tax Engine harus mempertimbangkan klasifikasi transaksi, pihak yang terlibat, status perpajakan, pengecualian, dokumen pendukung, dan aturan yang berlaku.

## **4.4 Non-functional requirements**

| Area            | Requirement                                        |
| --------------- | -------------------------------------------------- |
| Security        | RBAC, MFA untuk akses sensitif, enkripsi           |
| Data isolation  | Isolasi data berdasarkan perusahaan dan klien      |
| Performance     | Target p95 API internal umum di bawah 500 ms       |
| Availability    | Target awal 99,5% untuk aplikasi internal          |
| Auditability    | Riwayat aktivitas dan perubahan data               |
| Reliability     | Transaksi database atomik                          |
| Scalability     | Mendukung pertumbuhan klien dan transaksi          |
| Backup          | Backup terjadwal dan recovery teruji               |
| Maintainability | Modular monolith dengan batas domain yang jelas    |
| Observability   | Structured logging, metrics, request ID            |
| Compliance      | Perlindungan data pribadi dan ketentuan perpajakan |

Angka performa di atas adalah target awal yang perlu diuji melalui load testing, bukan jaminan performa.

# **5. Rancangan ERD**

Sekarang kita masuk ke desain data.

Saya menyarankan PostgreSQL dengan pendekatan relational database. Untuk aplikasi akuntansi dan pajak, konsistensi relasional lebih penting daripada fleksibilitas schema yang berlebihan.

## **5.1 Prinsip database design**

Ada beberapa keputusan fundamental:

1. Organisasi konsultan menjadi pemilik seluruh data.
2. Client dan Company merupakan entitas terpisah.
3. Transaksi keuangan selalu terkait dengan Company.
4. Semua transaksi memiliki periode akuntansi.
5. Perhitungan pajak mempunyai histori dan versi aturan.
6. Dokumen dapat terhubung ke beberapa jenis entitas melalui relasi yang terdefinisi.
7. Semua nominal menggunakan `NUMERIC`, bukan `FLOAT` atau `DOUBLE`.
8. Setiap transaksi yang sudah diposting memiliki jejak sumber.

### **Struktur relasi utama**

\#chatgpt-mermaid-\_r_rr\_{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";font-size:16px;fill:rgb(237, 237, 237);}@keyframes edge-animation-frame{from{stroke-dashoffset:0;}}@keyframes dash{to{stroke-dashoffset:0;}}#chatgpt-mermaid-\_r_rr\_ .edge-animation-slow{stroke-dasharray:9,5!important;stroke-dashoffset:900;animation:dash 50s linear infinite;stroke-linecap:round;}#chatgpt-mermaid-\_r_rr\_ .edge-animation-fast{stroke-dasharray:9,5!important;stroke-dashoffset:900;animation:dash 20s linear infinite;stroke-linecap:round;}#chatgpt-mermaid-\_r_rr\_ .error-icon{fill:rgb(48, 48, 48);}#chatgpt-mermaid-\_r_rr\_ .error-text{fill:rgb(237, 237, 237);stroke:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_rr\_ .edge-thickness-normal{stroke-width:1px;}#chatgpt-mermaid-\_r_rr\_ .edge-thickness-thick{stroke-width:3.5px;}#chatgpt-mermaid-\_r_rr\_ .edge-pattern-solid{stroke-dasharray:0;}#chatgpt-mermaid-\_r_rr\_ .edge-thickness-invisible{stroke-width:0;fill:none;}#chatgpt-mermaid-\_r_rr\_ .edge-pattern-dashed{stroke-dasharray:3;}#chatgpt-mermaid-\_r_rr\_ .edge-pattern-dotted{stroke-dasharray:2;}#chatgpt-mermaid-\_r_rr\_ .marker{fill:rgb(175, 175, 175);stroke:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_rr\_ .marker.cross{stroke:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_rr\_ svg{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";font-size:16px;}#chatgpt-mermaid-\_r_rr\_ p{margin:0;}#chatgpt-mermaid-\_r_rr\_ .entityBox{fill:rgb(9, 23, 44);stroke:rgb(31, 78, 148);}#chatgpt-mermaid-\_r_rr\_ .relationshipLabelBox{fill:rgb(48, 48, 48);opacity:0.7;background-color:rgb(48, 48, 48);}#chatgpt-mermaid-\_r_rr\_ .relationshipLabelBox rect{opacity:0.5;}#chatgpt-mermaid-\_r_rr\_ .labelBkg{background-color:rgba(48, 48, 48, 0.5);}#chatgpt-mermaid-\_r_rr\_ .edgeLabel{background-color:rgb(0, 0, 0);}#chatgpt-mermaid-\_r_rr\_ .edgeLabel .label rect{fill:rgb(0, 0, 0);}#chatgpt-mermaid-\_r_rr\_ .edgeLabel .label text{fill:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_rr\_ .edgeLabel .label{fill:rgb(31, 78, 148);font-size:14px;}#chatgpt-mermaid-\_r_rr\_ .label{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";color:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_rr\_ .edge-pattern-dashed{stroke-dasharray:8,8;}#chatgpt-mermaid-\_r_rr\_ .node rect,#chatgpt-mermaid-\_r_rr\_ .node circle,#chatgpt-mermaid-\_r_rr\_ .node ellipse,#chatgpt-mermaid-\_r_rr\_ .node polygon{fill:rgb(9, 23, 44);stroke:rgb(31, 78, 148);stroke-width:1px;}#chatgpt-mermaid-\_r_rr\_ .relationshipLine{stroke:rgb(175, 175, 175);stroke-width:1px;fill:none;}#chatgpt-mermaid-\_r_rr\_ .marker{fill:none!important;stroke:rgb(175, 175, 175)!important;stroke-width:1;}#chatgpt-mermaid-\_r_rr\_ [data-look=neo].labelBkg{background-color:rgba(48, 48, 48, 0.5);}#chatgpt-mermaid-\_r_rr\_ .node .neo-node{stroke:rgb(31, 78, 148);}#chatgpt-mermaid-\_r_rr\_ [data-look="neo"].node rect,#chatgpt-mermaid-\_r_rr\_ [data-look="neo"].cluster rect,#chatgpt-mermaid-\_r_rr\_ [data-look="neo"].node polygon{stroke:url(#chatgpt-mermaid-\_r_rr\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_rr\_ [data-look="neo"].swimlane.cluster rect{filter:none;}#chatgpt-mermaid-\_r_rr\_ [data-look="neo"].node path{stroke:url(#chatgpt-mermaid-\_r_rr\_-gradient);stroke-width:1px;}#chatgpt-mermaid-\_r_rr\_ [data-look="neo"].node .outer-path{filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_rr\_ [data-look="neo"].node .neo-line path{stroke:rgb(31, 78, 148);filter:none;}#chatgpt-mermaid-\_r_rr\_ [data-look="neo"].node circle{stroke:url(#chatgpt-mermaid-\_r_rr\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_rr\_ [data-look="neo"].node circle .state-start{fill:#000000;}#chatgpt-mermaid-\_r_rr\_ [data-look="neo"].icon-shape .icon{fill:url(#chatgpt-mermaid-\_r_rr\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_rr\_ [data-look="neo"].icon-shape .icon-neo path{stroke:url(#chatgpt-mermaid-\_r_rr\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_rr\_ :root{--mermaid-font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";}ORGANIZATIONUSERSCLIENTSCOMPANIESBRANCHESENGAGEMENTSENGAGEMENT_ASSIGNMENTSFISCAL_PERIODSACCOUNTING_PERIODSJOURNAL_ENTRIESJOURNAL_LINESACCOUNTSTAX_TRANSACTIONSTAX_TYPESTAX_CALCULATIONSTAX_RULESTAX_RETURNSTAX_RETURN_DETAILSTAX_DOCUMENTSAUDIT_LOGSemploysmanagesownshasreceivesassignsworkshashasrecordscontainsreferencedhasclassifiescalculatesappliesfilescontainsownsgenerates

Ini adalah ERD tingkat domain, bukan keseluruhan schema fisik. Kita akan memperluasnya menjadi beberapa kelompok tabel.

## **5.2 Identity & organization**

| Table                  | Kolom utama                                         |
| ---------------------- | --------------------------------------------------- |
| organizations          | id, name, code                                      |
| users                  | id, organization_id, name, email, password_hash     |
| roles                  | id, code, name, permissions                         |
| clients                | id, organization_id, client_code, client_type, name |
| client_assignments     | client_id, user_id, access_scope                    |
| companies              | id, client_id, company_code, legal_name, npwp       |
| branches               | id, company_id, branch_code, name                   |
| engagements            | id, company_id, service_type, start_date, end_date  |
| engagement_assignments | id, engagement_id, user_id, assignment_role         |

Catatan: `organization_id` tetap berguna meskipun aplikasi hanya untuk satu kantor. Ini membuat batas kepemilikan data eksplisit dan mempermudah pengembangan di masa depan. Setiap pengguna memiliki satu peran (`users.role_id`), dan daftar izin peran disimpan pada `roles.permissions` agar pengelolaan cukup memakai satu tabel.

## **5.3 Accounting domain**

| Table                  | Kolom utama                                             |
| ---------------------- | ------------------------------------------------------- |
| accounts               | id, company_id, code, name, account_type                |
| accounting_periods     | id, company_id, period_start, period_end, status        |
| journal_entries        | id, company_id, period_id, journal_number, date, status |
| journal_lines          | id, journal_entry_id, account_id, debit, credit         |
| customers              | id, company_id, name, tax_identity                      |
| suppliers              | id, company_id, name, tax_identity                      |
| sales_invoices         | id, company_id, customer_id, invoice_number, total      |
| sales_invoice_lines    | id, invoice_id, account_id, quantity, unit_price        |
| purchase_invoices      | id, company_id, supplier_id, invoice_number, total      |
| purchase_invoice_lines | id, invoice_id, account_id, quantity, unit_price        |
| payments               | id, company_id, payment_date, amount, payment_type      |

Satu invoice dapat menghasilkan lebih dari satu jurnal dalam siklus bisnisnya, misalnya saat invoice diterbitkan dan ketika pembayaran diterima.

Karena itu, kita memerlukan tabel relasi sumber transaksi ke jurnal, misalnya `journal_sources`, agar tidak mengunci hubungan satu invoice dengan satu jurnal saja.

## **5.4 Tax configuration domain**

| Table               | Kolom utama                                              |
| ------------------- | -------------------------------------------------------- |
| tax_types           | id, code, name                                           |
| tax_objects         | id, tax_type_id, code, name                              |
| tax_rules           | id, tax_object_id, version, effective_from, effective_to |
| tax_rule_conditions | id, tax_rule_id, condition_type, condition_value         |
| tax_rule_rates      | id, tax_rule_id, rate_type, rate_value                   |
| tax_rule_references | id, tax_rule_id, regulation_number, article              |
| tax_profiles        | id, company_id, tax_identity, pkp_status                 |
| tax_configurations  | id, company_id, tax_type_id, configuration               |

Penting: aturan pajak sebaiknya tidak hanya memiliki satu kolom `rate`.

Contohnya, PPh 21 membutuhkan aturan yang dapat bergantung pada penghasilan, status, periode, dan metode penghitungan. PPN juga dapat mempunyai perlakuan berbeda berdasarkan objek dan ketentuan yang berlaku.

Karena itu, Tax Engine harus menggunakan rule evaluator, bukan sekadar perkalian nilai transaksi dengan tarif.

## **5.5 Tax transaction domain**

| Table                 | Kolom utama                                                          |
| --------------------- | -------------------------------------------------------------------- |
| tax_transactions      | id, company_id, tax_type_id, tax_period_id, source_type, source_id   |
| tax_calculations      | id, tax_transaction_id, tax_rule_id, input_snapshot, result_snapshot |
| tax_calculation_lines | id, calculation_id, component, tax_base, rate, amount                |
| tax_periods           | id, company_id, tax_type_id, period_start, period_end, status        |
| withholding_documents | id, company_id, tax_transaction_id, document_number                  |
| tax_invoices          | id, company_id, invoice_number, tax_date, status                     |
| tax_invoice_lines     | id, tax_invoice_id, tax_base, tax_amount                             |
| tax_payments          | id, company_id, tax_period_id, amount, payment_date                  |
| tax_adjustments       | id, company_id, tax_period_id, adjustment_type, amount               |

`input_snapshot` dan `result_snapshot` dapat menggunakan JSONB untuk menyimpan data kalkulasi yang bervariasi. Namun, data yang perlu dicari, direlasikan, atau dijumlahkan secara konsisten tetap harus disimpan pada kolom atau tabel relasional.

## **5.6 Fiscal reconciliation domain**

| Table                     | Kolom utama                                                    |
| ------------------------- | -------------------------------------------------------------- |
| fiscal_reconciliations    | id, company_id, fiscal_year, status                            |
| fiscal_adjustments        | id, reconciliation_id, account_id, adjustment_type, amount     |
| fiscal_adjustment_sources | id, adjustment_id, journal_line_id                             |
| fiscal_losses             | id, company_id, fiscal_year, original_amount, remaining_amount |
| fiscal_loss_utilizations  | id, fiscal_loss_id, reconciliation_id, utilized_amount         |

Relasi `fiscal_adjustment_sources` memungkinkan satu koreksi fiskal berasal dari banyak transaksi.

Ini penting ketika auditor atau reviewer ingin menelusuri alasan perbedaan laba komersial dan fiskal.

## **5.7 Tax reporting & integration domain**

| Table                   | Kolom utama                                                 |
| ----------------------- | ----------------------------------------------------------- |
| tax_returns             | id, company_id, tax_period_id, return_type, status          |
| tax_return_details      | id, tax_return_id, field_code, amount                       |
| tax_return_versions     | id, tax_return_id, version, snapshot                        |
| tax_submissions         | id, tax_return_id, channel, external_reference, status      |
| integration_connections | id, provider, connection_status, configuration              |
| integration_jobs        | id, submission_id, job_type, status                         |
| integration_logs        | id, integration_job_id, request_metadata, response_metadata |
| tax_documents           | id, company_id, document_type, storage_key                  |
| document_relations      | id, document_id, entity_type, entity_id                     |
| audit_logs              | id, user_id, entity_type, entity_id, action, changes        |

Untuk `integration_connections`, kredensial rahasia tidak boleh disimpan sebagai teks biasa dalam konfigurasi. Gunakan secret manager atau mekanisme enkripsi dengan pengelolaan kunci yang benar.

# **6. Data relationship dan constraint penting**

ERD sebelumnya perlu diperkuat dengan constraint agar integritas data terjaga.

Berikut constraint yang saya rekomendasikan.

| Entity          | Constraint                                                               |
| --------------- | ------------------------------------------------------------------------ |
| clients         | UNIQUE (organization_id, client_code)                                    |
| companies       | UNIQUE (client_id, company_code)                                         |
| accounts        | UNIQUE (company_id, code)                                                |
| journal_entries | UNIQUE (company_id, journal_number)                                      |
| tax_periods     | UNIQUE (company_id, tax_type_id, period_start)                           |
| tax_rules       | Version harus unik untuk tax object terkait                              |
| tax_returns     | UNIQUE berdasarkan perusahaan, periode, jenis SPT, dan versi yang sesuai |
| tax_invoices    | Nomor faktur harus mengikuti aturan keunikan yang berlaku                |
| users           | Email unik dalam organisasi                                              |

Ada beberapa aturan implementasi tambahan:

**A. Foreign key dan isolasi perusahaan**

Jangan hanya mengandalkan pemeriksaan `company_id` di aplikasi. Untuk relasi antarentitas, gunakan composite foreign key apabila diperlukan.

Misalnya `journal_lines` harus memastikan bahwa `account_id` memang berasal dari perusahaan yang sama dengan `journal_entries`.

**B. Journal integrity**

Setiap jurnal harus mempunyai minimal dua baris dan:

\\[ \sum Debit = \sum Credit \\]

Validasi dilakukan sebelum posting. Untuk transaksi multi-currency, keseimbangan harus diperiksa berdasarkan mata uang fungsional setelah proses konversi yang benar.

**C. Immutable records**

Data berikut harus memiliki histori yang tidak dapat diubah secara diam-diam:

- Journal yang sudah posted.
- Tax calculation yang sudah approved.
- Tax return yang sudah submitted.
- Bukti pembayaran.
- Bukti penerimaan pelaporan.

**D. Period separation**

Jangan menggunakan satu tabel periode untuk seluruh kebutuhan tanpa membedakan konteks.

`accounting_periods` dan `tax_periods` memiliki lifecycle berbeda. Keduanya harus bisa dihubungkan, tetapi tidak harus memiliki tanggal dan status yang sama.

# **7. System architecture**

Detail arsitektur teknis, stack, dan struktur folder dibahas di [TRD](./TRD.md). PRD hanya menetapkan batas produk dan domain.

**Ringkasan keputusan arsitektur:**

- Aplikasi internal single-organization dengan pendekatan modular monolith.
- Frontend dan backend memakai Next.js 16 App Router (TypeScript), dengan Route Handlers `/api/v1`.
- PostgreSQL sebagai database utama; Redis untuk cache dan antrean bila diperlukan.
- Object storage untuk dokumen perpajakan.
- Transactional outbox untuk proses eksternal (DJP/PJAP, notifikasi).
- Batas domain: identity, client, engagement, accounting, tax, fiscal, reporting, document, workflow, integration, dan audit.
- Aturan pajak wajib terversi dan perubahan aturan tidak boleh mengubah hasil kalkulasi historis.

Struktur folder, batas modul, dan keputusan teknis lainnya mengikuti [TRD](./TRD.md).

# **8. API requirements**

API dirancang dengan REST dan versioning.

Contoh endpoint:

| Method | Endpoint                            | Fungsi                   |
| ------ | ----------------------------------- | ------------------------ |
| GET    | `/api/v1/clients`                   | Daftar klien             |
| POST   | `/api/v1/clients`                   | Membuat klien            |
| GET    | `/api/v1/companies`                 | Daftar perusahaan        |
| POST   | `/api/v1/companies`                 | Membuat perusahaan       |
| GET    | `/api/v1/companies/{id}/accounts`   | Daftar COA               |
| POST   | `/api/v1/journals`                  | Membuat jurnal           |
| POST   | `/api/v1/journals/{id}/post`        | Posting jurnal           |
| GET    | `/api/v1/accounting/general-ledger` | Buku besar               |
| POST   | `/api/v1/tax/calculations`          | Menghitung pajak         |
| GET    | `/api/v1/tax/periods`               | Daftar masa pajak        |
| POST   | `/api/v1/tax/reconciliations`       | Membuat rekonsiliasi     |
| POST   | `/api/v1/tax/returns`               | Membuat SPT              |
| POST   | `/api/v1/tax/returns/{id}/submit`   | Memulai proses pelaporan |
| GET    | `/api/v1/integrations/jobs`         | Melihat status integrasi |

Untuk endpoint posting, pembayaran, dan submission, gunakan idempotency key agar retry tidak menghasilkan transaksi ganda.

# **9. MVP — Minimum Viable Product**

Saya tidak merekomendasikan langsung mengimplementasikan seluruh 12 modul.

MVP harus membuktikan bahwa satu siklus akuntansi dan perpajakan dapat berjalan secara benar.

Prioritas MVP (terkait layanan **Lugali.Project JASA PELAPORAN KEUANGAN DAN PAJAK R**)

| Modul          | Scope MVP                              |
| -------------- | -------------------------------------- |
| Identity       | Login, RBAC, permission                |
| Client         | CRUD klien dan perusahaan              |
| Import         | Upload Excel/CSV                       |
| Fiscal Report | Neraca & Laba Rugi                     |
| Tax Engine     | PPh OP & PPh BADAN (Final/22%)        |
| SPT            | SPT Tahunan OP & BADAN                 |
| Documents      | Upload dan arsip BPE                   |
| Workflow       | Draft, review, approve                 |
| Audit          | Riwayat perubahan                      |

Integrasi Coretax langsung dapat menjadi fase berikutnya setelah mekanisme akses resmi, spesifikasi teknis, dan mitra integrasinya terverifikasi.

### **MVP acceptance criteria**

Produk MVP dianggap memenuhi kebutuhan apabila:

1. Admin dapat membuat klien dan perusahaan.
2. Konsultan dapat ditugaskan untuk menangani klien.
3. Staf dapat membuat SPT Tahunan Orang Pribadi dan Badan (SPT OP/Badan) dari data input manual atau import Excel/CSV.
4. Sistem menghasilkan jurnal yang seimbang.
5. Sistem menghitung pajak (PPh OP, PPh BADAN) berdasarkan aturan terversi.
6. Hasil pajak dapat ditelusuri ke transaksi sumber.
7. Sistem dapat menghasilkan trial balance dan laporan keuangan fiskal (Neraca & Laba Rugi).
8. Sistem dapat membuat rekapitulasi pajak per periode.
9. Supervisor dapat menyetujui atau mengembalikan pekerjaan (maker-checker).
10. Bukti penerimaan elektronik (BPE) tersimpan setelah pelaporan berhasil.
11. Status SPT menjadi `Completed` setelah pengarsipan dan konfirmasi client.
12. Setiap perubahan penting tercatat dalam audit log.

# **10. Risiko dan keputusan desain**

Ada beberapa risiko yang perlu kita antisipasi sejak awal.

| Risiko                | Mitigasi                                          |
| --------------------- | ------------------------------------------------- |
| Perubahan regulasi    | Tax rule versioning                               |
| Kesalahan kalkulasi   | Unit test dan golden test berdasarkan kasus resmi |
| Data klien bocor      | RBAC, scope restriction, encryption               |
| Jurnal tidak seimbang | Database transaction dan validasi posting         |
| Integrasi DJP gagal   | Retry, idempotency, integration queue             |
| Dokumen hilang        | Backup dan versioning                             |
| Perbedaan laporan     | Reconciliation engine                             |
| Salah pelaporan       | Maker-checker approval                            |

Khusus peraturan perpajakan, kita membutuhkan sumber referensi resmi dan proses validasi oleh konsultan pajak yang kompeten sebelum suatu aturan diaktifkan di production.

## **11. Roadmap implementasi**

Berikut urutan pengerjaan yang saya sarankan untuk proyek ini.

| Tahap | Fokus                | Deliverable                      |
| ----- | -------------------- | -------------------------------- |
| 1     | Product Foundation   | PRD, BRD, ERD                    |
| 2     | Database Design      | PostgreSQL schema dan migrations |
| 3     | System Foundation    | Auth, RBAC, client management    |
| 4     | Accounting Core      | COA, journal, ledger             |
| 5     | Tax Engine           | Tax rules dan calculation        |
| 6     | Tax Operations       | PPh, PPN, tax documents          |
| 7     | Fiscal & Reporting   | Rekonsiliasi dan laporan         |
| 8     | Workflow             | Review dan approval              |
| 9     | Integration          | Coretax/PJAP adapters            |
| 10    | Production Readiness | Testing, security, deployment    |

Estimasi durasi belum saya tetapkan karena perlu diketahui jumlah developer, ketersediaan subject matter expert perpajakan, dan kompleksitas integrasi.

# **12. Keputusan yang sudah dikunci**

Tiga keputusan berikut sudah final dan menjadi acuan seluruh dokumen.

| No | Pertanyaan | Keputusan |
| -- | ---------- | --------- |
| 1 | Bentuk klien yang dikelola | Individu dan badan usaha |
| 2 | Sumber data transaksi akuntansi | Input manual dan import Excel/CSV |
| 3 | Akses klien | Tidak ada akun/login klien di aplikasi |

**Konsekuensi:**

- Model data wajib membedakan `client_type` Individual dan Corporate.
- Import Excel/CSV menjadi fitur inti, bukan tambahan; diperlukan staging, validasi, dan riwayat import.
- **Client tidak memiliki login ke aplikasi.** Semua aktivitas operasional (pembuatan SPT, input data, review, approve, pelaporan, dan arsip) dilakukan oleh staff/konsultan di dalam aplikasi. Client hanya memberikan dokumen dan konfirmasi di luar sistem (misalnya WhatsApp atau email).
- Klien tidak boleh mengubah data akuntansi atau perpajakan.
- Administrasi, review, dan persetujuan tetap di tangan kantor konsultan.
- Portal klien dihapus dari scope MVP; fitur Client Portal tidak diimplementasikan.

Perubahan keputusan ini dicatat di PRD versi ini (belum diimplementasikan di kode).

**Catatan:** keputusan teknis ada di [TRD](./TRD.md), rancangan data ada di [ERD](./ERD.md), dan kontrak API ada di [API](./API.md).
