export type BarisLaporanJenis = "nrc" | "lr" | "nrc_pajak" | "lr_pajak";

export interface BarisLaporanTemplate {
  jenis: BarisLaporanJenis;
  kode: string;
  nama: string;
  urutan: number;
  perlakuan: string;
}

const nrc: [string, string, string][] = [
  ["1", "Aset Lancar", "aset"],
  ["2", "Kas dan Bank", "aset"],
  ["3", "Piutang Usaha", "aset"],
  ["4", "Persediaan", "aset"],
  ["5", "Aset Lancar Lainnya", "aset"],
  ["6", "Aset Tetap", "aset"],
  ["7", "Akumulasi Penyusutan", "aset"],
  ["8", "Aset Tidak Berwujud", "aset"],
  ["9", "Aset Lainnya", "aset"],
  ["10", "Hutang Lancar", "hutang_modal"],
  ["11", "Hutang Dagang", "hutang_modal"],
  ["12", "Hutang Pajak", "hutang_modal"],
  ["13", "Hutang Jangka Panjang", "hutang_modal"],
  ["14", "Modal", "hutang_modal"],
  ["15", "Laba Periode Berjalan", "hutang_modal"],
];

const lr: [string, string, string][] = [
  ["1", "Penjualan", "pendapatan"],
  ["2", "Diskon dan Retur Penjualan", "pendapatan"],
  ["3", "Penjualan Neto", "subtotal"],
  ["4", "Harga Pokok Penjualan", "hpp"],
  ["5", "Persediaan Awal Bahan Baku", "hpp"],
  ["6", "Pembelian Bahan Baku", "hpp"],
  ["7", "Persediaan Akhir Bahan Baku", "hpp"],
  ["8", "Biaya Produksi Tidak Langsung", "hpp"],
  ["9", "Persediaan Awal Barang Jadi", "hpp"],
  ["10", "Persediaan Akhir Barang Jadi", "hpp"],
  ["11", "Laba Kotor", "subtotal"],
  ["12", "Biaya Administrasi dan Umum", "biaya"],
  ["13", "Biaya Pemasaran", "biaya"],
  ["14", "Penyusutan dan Amortisasi", "biaya"],
  ["15", "Pendapatan Lain-lain", "pendapatan"],
  ["16", "Biaya Lain-lain", "biaya"],
  ["17", "Laba Sebelum Pajak", "subtotal"],
  ["18", "PPh Pasal 4(2)", "biaya"],
  ["19", "Laba Setelah Pajak", "subtotal"],
];

const nrcPajak: [string, string, string][] = [
  ["1", "Aset", "aset"],
  ["2", "Hutang dan Modal", "hutang_modal"],
];

const lrPajak: [string, string, string][] = [
  ["1", "Penghasilan Neto Fiskal", "pendapatan"],
  ["2", "Beban yang Diperkenankan", "biaya"],
  ["3", "Laba Fiskal", "subtotal"],
];

function bangun(
  jenis: BarisLaporanJenis,
  rows: [string, string, string][],
): BarisLaporanTemplate[] {
  return rows.map(([kode, nama, perlakuan], index) => ({
    jenis,
    kode,
    nama,
    perlakuan,
    urutan: index + 1,
  }));
}

export const TEMPLATE_BARIS_LAPORAN: BarisLaporanTemplate[] = [
  ...bangun("nrc", nrc),
  ...bangun("lr", lr),
  ...bangun("nrc_pajak", nrcPajak),
  ...bangun("lr_pajak", lrPajak),
];
