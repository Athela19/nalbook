# 09 — Penyelesaian Layanan: Checklist, Billing, Coretax/BPE & Arsip

Status: **BELUM DIBUAT** · Rilis 3 · Acuan: PRD FR-83…FR-86; TRD bab 8; ERD: `engagement`, `checklist_layanan`, `pembayaran_pajak`, `pelaporan_spt`, `dokumen_arsip`.

## Tujuan

Mengelola rantai penyerahan jasa `JASA.md` per klien/tahun: sub-layanan yang
selesai secara manual di Coretax (ID billing, pembayaran, pelaporan, BPE)
tercatat, terarsip, dan terpantau di satu tempat.

## Acuan referensi

- `docs/refs/JASA.md` bab 1–3: langkah ID billing, pendampingan pembayaran,
  pelaporan Coretax, pengambilan & penyerahan BPE, pemeriksaan status,
  arsip dokumen bulanan muncul di ketiga jasa SPT.

## Cakupan

1. Checklist otomatis per paket engagement dari daftar kode sub-layanan JASA (FR-83): status, penanggung jawab, tanggal, tautan dokumen.
2. Pencatatan billing & pembayaran (FR-84): jenis pajak, masa, nominal (dari modul 06/08), kode billing dari Coretax, status & bukti bayar.
3. Pencatatan pelaporan (FR-85): tanggal lapor Coretax, status penerimaan DJP, BPE terunggah & tanggal serah ke klien. Aplikasi **tidak** memanggil Coretax/DJP.
4. Arsip dokumen (FR-86): bukti potong, billing, bukti bayar, BPE, LK/SPT final, laporan Tax Planning — object storage dengan otorisasi per klien.
5. Pengingat tenggat masa/tahunan dari engagement aktif di beranda (tanpa notifikasi eksternal v1).

## Kriteria selesai

- Satu engagement contoh SPT Masa 12 masa × 5 jenis pajak dapat ditandai
  selesai end-to-end (hitung → billing → bayar → lapor → BPE) dengan dokumen
  terarsip per langkah.
- Pengguna peran klien (bila dibuat) hanya melihat kliennya; staf lain tidak
  bisa membuka arsip klien yang bukan tugasnya (tes otorisasi TRD bab 8).
- Catatan di `docs/feat/09-penyelesaian-layanan-arsip.md`.
