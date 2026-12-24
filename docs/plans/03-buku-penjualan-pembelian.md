# 03 — Buku Penjualan, Pembelian, Biaya Non-Mutasi & Subledger

Status: **BELUM DIBUAT** · Rilis 1–2 · Acuan: PRD FR-18…FR-22, BR-02, BR-05; TRD bab 5.1; ERD: `faktur_penjualan`, `baris_pembelian`, `biaya_non_mutasi`, `stok_opname`.

## Tujuan

Sumber pengakuan non-kas yang di LK diakui lewat ADJ dari rekap: penjualan
per faktur dan pembelian/maklun per kategori, plus beban yang tidak lewat bank,
sehingga piutang/hutang dapat dibangun ulang per pihak.

## Cakupan

1. Buku Penjualan level faktur (FR-18) + jurnal derivasi piutang/penjualan; normalisasi nama customer (duplikat beda ejaan dilaporkan).
2. Buku Pembelian per kategori per masa (FR-19) + jurnal ke pembelian/akun maklun lawan hutang dagang/maklun; dukungan level faktur pembelian bila format klien memberi.
3. Biaya non-mutasi (FR-20) sebagai transaksi tersendiri yang ikut WS.
4. Stok opname bahan baku/WIP/barang jadi sebagai bukti persediaan akhir (sumber ADJ modul 04).
5. Subledger piutang per customer (FR-21) dan hutang per supplier (FR-22) sebagai query + selisih lawan akun di WS; pembayaran diambil dari transaksi kas yang pihaknya cocok.
6. Komparasi pembelian vs WS internal klien (gaya PEMBELIAN WS ORI) masuk modul 06 bersama equalisasi.

## Kriteria selesai

- Dari buku penjualan+pembelian+kas contoh LK 2025, saldo piutang dagang dan
  hutang dagang/maklun per subledger sama dengan saldo WS file (±Rp1).
- Tidak ada pengakuan ganda: pembayaran kas atas faktur pembelian/penjualan
  tidak membuat jurnal penjualan/pembelian kedua.
