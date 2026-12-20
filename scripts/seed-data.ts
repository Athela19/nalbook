import { existsSync, readFileSync } from "node:fs";
import { and, eq, isNull } from "drizzle-orm";
import {
  akun,
  barisLaporan,
  klien,
  periodeBuku,
  saldoAwalAkun,
  tarifPajak,
  users,
} from "../src/server/db/schema";

function loadDotEnv(): void {
  if (!existsSync(".env")) {
    return;
  }
  for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (match && process.env[match[1]] === undefined) {
      process.env[match[1]] = match[2].replace(/^["']|["']$/g, "");
    }
  }
}

interface KlienSeed {
  nama: string;
  npwp: string;
  jenisWp: string;
  bentukUsaha: string;
  industri: string;
  alamat: string;
  periodeNama: string;
  tanggalMulai: string;
  tanggalAkhir: string;
}

const KLIEN_SEEDS: KlienSeed[] = [
  { nama: "PT Contoh Garmen", npwp: "00.000.000.0-000.000", jenisWp: "badan", bentukUsaha: "PT", industri: "Garmen", alamat: "Jl. Contoh No. 1", periodeNama: "2026", tanggalMulai: "2026-01-01", tanggalAkhir: "2026-12-31" },
  { nama: "CV Contoh Dagang", npwp: "00.000.000.1-000.001", jenisWp: "badan", bentukUsaha: "CV", industri: "Perdagangan", alamat: "Jl. Contoh No. 2", periodeNama: "2025", tanggalMulai: "2025-01-01", tanggalAkhir: "2025-12-31" },
  { nama: "PT Contoh Jasa Konsultan", npwp: "00.000.000.2-000.002", jenisWp: "badan", bentukUsaha: "PT", industri: "Jasa", alamat: "Jl. Contoh No. 3", periodeNama: "2026", tanggalMulai: "2026-01-01", tanggalAkhir: "2026-12-31" },
  { nama: "UD Contoh Sejahtera", npwp: "00.000.000.3-000.003", jenisWp: "orang_pribadi", bentukUsaha: "UD", industri: "Retail", alamat: "Jl. Contoh No. 4", periodeNama: "2025", tanggalMulai: "2025-01-01", tanggalAkhir: "2025-12-31" },
  { nama: "PT Contoh Manufaktur", npwp: "00.000.000.4-000.004", jenisWp: "badan", bentukUsaha: "PT", industri: "Manufaktur", alamat: "Jl. Contoh No. 5", periodeNama: "2024", tanggalMulai: "2024-01-01", tanggalAkhir: "2024-12-31" },
  { nama: "Budi Contoh", npwp: "00.000.000.5-000.005", jenisWp: "orang_pribadi", bentukUsaha: "Perorangan", industri: "Jasa", alamat: "Jl. Contoh No. 6", periodeNama: "2026", tanggalMulai: "2026-01-01", tanggalAkhir: "2026-12-31" },
  { nama: "Yayasan Contoh Pendidikan", npwp: "00.000.000.6-000.006", jenisWp: "badan", bentukUsaha: "Yayasan", industri: "Pendidikan", alamat: "Jl. Contoh No. 7", periodeNama: "2025", tanggalMulai: "2025-01-01", tanggalAkhir: "2025-12-31" },
  { nama: "PT Contoh Kuliner", npwp: "00.000.000.7-000.007", jenisWp: "badan", bentukUsaha: "PT", industri: "Kuliner", alamat: "Jl. Contoh No. 8", periodeNama: "2026", tanggalMulai: "2026-01-01", tanggalAkhir: "2026-12-31" },
  { nama: "CV Contoh Logistik", npwp: "00.000.000.8-000.008", jenisWp: "badan", bentukUsaha: "CV", industri: "Logistik", alamat: "Jl. Contoh No. 9", periodeNama: "2025", tanggalMulai: "2025-01-01", tanggalAkhir: "2025-12-31" },
  { nama: "Sari Contoh", npwp: "00.000.000.9-000.009", jenisWp: "orang_pribadi", bentukUsaha: "Perorangan", industri: "Perdagangan", alamat: "Jl. Contoh No. 10", periodeNama: "2024", tanggalMulai: "2024-01-01", tanggalAkhir: "2024-12-31" },
  { nama: "PT Contoh Teknologi", npwp: "00.000.000.10-000.010", jenisWp: "badan", bentukUsaha: "PT", industri: "Teknologi Informasi", alamat: "Jl. Contoh No. 11", periodeNama: "2026", tanggalMulai: "2026-01-01", tanggalAkhir: "2026-12-31" },
  { nama: "PT Klinik Contoh Sehat", npwp: "00.000.000.11-000.011", jenisWp: "badan", bentukUsaha: "PT", industri: "Kesehatan", alamat: "Jl. Contoh No. 12", periodeNama: "2025", tanggalMulai: "2025-01-01", tanggalAkhir: "2025-12-31" },
];

const BARIS_SEEDS = [
  { jenis: "nrc", kode: "aset-lancar", nama: "Aset Lancar", urutan: 10, perlakuan: "aset" },
  { jenis: "nrc", kode: "aset-tetap", nama: "Aset Tetap", urutan: 20, perlakuan: "aset" },
  { jenis: "nrc", kode: "hutang-lancar", nama: "Hutang Lancar", urutan: 30, perlakuan: "hutang_modal" },
  { jenis: "nrc", kode: "modal", nama: "Modal", urutan: 40, perlakuan: "hutang_modal" },
  { jenis: "lr", kode: "penjualan", nama: "Penjualan", urutan: 10, perlakuan: "pendapatan" },
  { jenis: "lr", kode: "hpp", nama: "Harga Pokok Penjualan", urutan: 20, perlakuan: "hpp" },
  { jenis: "lr", kode: "beban-usaha", nama: "Beban Usaha", urutan: 30, perlakuan: "biaya" },
  { jenis: "lr", kode: "lainnya", nama: "Pendapatan/(Beban) Lain-lain", urutan: 40, perlakuan: "lainnya" },
  { jenis: "nrc_pajak", kode: "aset", nama: "Aset", urutan: 10, perlakuan: "aset" },
  { jenis: "nrc_pajak", kode: "hutang", nama: "Hutang", urutan: 20, perlakuan: "hutang_modal" },
  { jenis: "nrc_pajak", kode: "modal", nama: "Modal", urutan: 30, perlakuan: "hutang_modal" },
  { jenis: "lr_pajak", kode: "pendapatan", nama: "Pendapatan", urutan: 10, perlakuan: "pendapatan" },
  { jenis: "lr_pajak", kode: "hpp", nama: "Harga Pokok Penjualan", urutan: 20, perlakuan: "hpp" },
  { jenis: "lr_pajak", kode: "biaya", nama: "Biaya", urutan: 30, perlakuan: "biaya" },
] as const;

interface AkunSeed {
  kode: string;
  nama: string;
  tipe: string;
  saldoNormal: string | null;
  indukKode: string | null;
  barisNrc: string | null;
  barisLr: string | null;
  barisNrcPajak: string | null;
  barisLrPajak: string | null;
}

const AKUN_SEEDS: AkunSeed[] = [
  { kode: "1100", nama: "Kas dan Bank", tipe: "grup", saldoNormal: null, indukKode: null, barisNrc: null, barisLr: null, barisNrcPajak: null, barisLrPajak: null },
  { kode: "1100.01", nama: "Kas Kecil", tipe: "aset", saldoNormal: "debet", indukKode: "1100", barisNrc: "aset-lancar", barisLr: null, barisNrcPajak: "aset", barisLrPajak: null },
  { kode: "1101.01", nama: "Bank Contoh", tipe: "aset", saldoNormal: "debet", indukKode: "1100", barisNrc: "aset-lancar", barisLr: null, barisNrcPajak: "aset", barisLrPajak: null },
  { kode: "1200", nama: "Piutang Usaha", tipe: "aset", saldoNormal: "debet", indukKode: null, barisNrc: "aset-lancar", barisLr: null, barisNrcPajak: "aset", barisLrPajak: null },
  { kode: "1400", nama: "Persediaan", tipe: "aset", saldoNormal: "debet", indukKode: null, barisNrc: "aset-lancar", barisLr: null, barisNrcPajak: "aset", barisLrPajak: null },
  { kode: "1500", nama: "Aset Tetap", tipe: "aset", saldoNormal: "debet", indukKode: null, barisNrc: "aset-tetap", barisLr: null, barisNrcPajak: "aset", barisLrPajak: null },
  { kode: "2100", nama: "Hutang Dagang", tipe: "hutang", saldoNormal: "kredit", indukKode: null, barisNrc: "hutang-lancar", barisLr: null, barisNrcPajak: "hutang", barisLrPajak: null },
  { kode: "2200", nama: "Hutang Pajak", tipe: "hutang", saldoNormal: "kredit", indukKode: null, barisNrc: "hutang-lancar", barisLr: null, barisNrcPajak: "hutang", barisLrPajak: null },
  { kode: "3000", nama: "Modal", tipe: "modal", saldoNormal: "kredit", indukKode: null, barisNrc: "modal", barisLr: null, barisNrcPajak: "modal", barisLrPajak: null },
  { kode: "3100", nama: "Laba Ditahan", tipe: "modal", saldoNormal: "kredit", indukKode: null, barisNrc: "modal", barisLr: null, barisNrcPajak: null, barisLrPajak: null },
  { kode: "4100", nama: "Penjualan", tipe: "pendapatan", saldoNormal: "kredit", indukKode: null, barisNrc: null, barisLr: "penjualan", barisNrcPajak: null, barisLrPajak: "pendapatan" },
  { kode: "5100", nama: "Harga Pokok Penjualan", tipe: "hpp", saldoNormal: "debet", indukKode: null, barisNrc: null, barisLr: "hpp", barisNrcPajak: null, barisLrPajak: "hpp" },
  { kode: "6100", nama: "Biaya Administrasi dan Umum", tipe: "biaya", saldoNormal: "debet", indukKode: null, barisNrc: null, barisLr: "beban-usaha", barisNrcPajak: null, barisLrPajak: "biaya" },
  { kode: "6200", nama: "Biaya Gaji", tipe: "biaya", saldoNormal: "debet", indukKode: null, barisNrc: null, barisLr: "beban-usaha", barisNrcPajak: null, barisLrPajak: null },
  { kode: "6300", nama: "Biaya Pemasaran", tipe: "biaya", saldoNormal: "debet", indukKode: null, barisNrc: null, barisLr: "beban-usaha", barisNrcPajak: null, barisLrPajak: null },
];

const TARIF_SEEDS = [
  { jenis: "pph21_tetap", tarifPersen: "6.0000" },
  { jenis: "pph21_tenaga_ahli", tarifPersen: "2.5000" },
  { jenis: "pph23", tarifPersen: "2.0000" },
  { jenis: "pph4_2_final", tarifPersen: "0.5000" },
] as const;

const SALDO_AWAL_SEEDS = [
  { kode: "1100.01", debet: "25000000.00", kredit: "0.00" },
  { kode: "1101.01", debet: "75000000.00", kredit: "0.00" },
  { kode: "2100", debet: "0.00", kredit: "40000000.00" },
  { kode: "3000", debet: "0.00", kredit: "60000000.00" },
] as const;

async function main(): Promise<void> {
  loadDotEnv();
  const { db, pool } = await import("../src/server/db/client");

  try {
    const [auditUser] = await db.select({ id: users.id }).from(users).limit(1);
    const auditId = auditUser?.id ?? null;

    for (const seed of KLIEN_SEEDS) {
      const [existingKlien] = await db
        .select({ id: klien.id })
        .from(klien)
        .where(eq(klien.npwp, seed.npwp))
        .limit(1);
      let klienId = existingKlien?.id;
      if (!klienId) {
        const [row] = await db
          .insert(klien)
          .values({
            nama: seed.nama,
            npwp: seed.npwp,
            jenisWp: seed.jenisWp,
            bentukUsaha: seed.bentukUsaha,
            industri: seed.industri,
            alamat: seed.alamat,
            aktif: true,
            createdBy: auditId,
            updatedBy: auditId,
          })
          .returning({ id: klien.id });
        klienId = row.id;
      }

      const [existingPeriode] = await db
        .select({ id: periodeBuku.id })
        .from(periodeBuku)
        .where(
          and(
            eq(periodeBuku.klienId, klienId),
            eq(periodeBuku.tanggalMulai, seed.tanggalMulai),
          ),
        )
        .limit(1);
      let periodeId = existingPeriode?.id;
      if (!periodeId) {
        const [row] = await db
          .insert(periodeBuku)
          .values({
            klienId,
            nama: seed.periodeNama,
            tanggalMulai: seed.tanggalMulai,
            tanggalAkhir: seed.tanggalAkhir,
            createdBy: auditId,
            updatedBy: auditId,
          })
          .returning({ id: periodeBuku.id });
        periodeId = row.id;
      }

      const barisIds = new Map<string, string>();
      for (const barisSeed of BARIS_SEEDS) {
        const key = `${barisSeed.jenis}:${barisSeed.kode}`;
        const [existing] = await db
          .select({ id: barisLaporan.id })
          .from(barisLaporan)
          .where(
            and(
              eq(barisLaporan.klienId, klienId),
              eq(barisLaporan.jenis, barisSeed.jenis),
              eq(barisLaporan.kode, barisSeed.kode),
            ),
          )
          .limit(1);
        if (existing) {
          barisIds.set(key, existing.id);
        } else {
          const [row] = await db
            .insert(barisLaporan)
            .values({
              klienId,
              jenis: barisSeed.jenis,
              kode: barisSeed.kode,
              nama: barisSeed.nama,
              urutan: barisSeed.urutan,
              perlakuan: barisSeed.perlakuan,
              createdBy: auditId,
              updatedBy: auditId,
            })
            .returning({ id: barisLaporan.id });
          barisIds.set(key, row.id);
        }
      }

      const akunIds = new Map<string, string>();
      for (const akunSeed of AKUN_SEEDS) {
        const [existing] = await db
          .select({ id: akun.id })
          .from(akun)
          .where(and(eq(akun.klienId, klienId), eq(akun.kode, akunSeed.kode)))
          .limit(1);
        if (existing) {
          akunIds.set(akunSeed.kode, existing.id);
        } else {
          const [row] = await db
            .insert(akun)
            .values({
              klienId,
              kode: akunSeed.kode,
              nama: akunSeed.nama,
              tipe: akunSeed.tipe,
              saldoNormal: akunSeed.saldoNormal,
              indukId: akunSeed.indukKode ? (akunIds.get(akunSeed.indukKode) ?? null) : null,
              aktif: true,
              barisNrcId: akunSeed.barisNrc ? (barisIds.get(`nrc:${akunSeed.barisNrc}`) ?? null) : null,
              barisLrId: akunSeed.barisLr ? (barisIds.get(`lr:${akunSeed.barisLr}`) ?? null) : null,
              barisNrcPajakId: akunSeed.barisNrcPajak ? (barisIds.get(`nrc_pajak:${akunSeed.barisNrcPajak}`) ?? null) : null,
              barisLrPajakId: akunSeed.barisLrPajak ? (barisIds.get(`lr_pajak:${akunSeed.barisLrPajak}`) ?? null) : null,
              createdBy: auditId,
              updatedBy: auditId,
            })
            .returning({ id: akun.id });
          akunIds.set(akunSeed.kode, row.id);
        }
      }

      for (const saldoSeed of SALDO_AWAL_SEEDS) {
        const akunId = akunIds.get(saldoSeed.kode);
        if (!akunId) {
          continue;
        }
        const [existing] = await db
          .select({ periodeId: saldoAwalAkun.periodeId })
          .from(saldoAwalAkun)
          .where(
            and(
              eq(saldoAwalAkun.periodeId, periodeId),
              eq(saldoAwalAkun.akunId, akunId),
            ),
          )
          .limit(1);
        if (!existing) {
          await db.insert(saldoAwalAkun).values({
            periodeId,
            akunId,
            debet: saldoSeed.debet,
            kredit: saldoSeed.kredit,
          });
        }
      }

      console.log(`Seed selesai: ${seed.nama} (periode ${seed.periodeNama})`);
    }

    let tarifDibuat = 0;
    for (const seed of TARIF_SEEDS) {
      const [existing] = await db
        .select({ id: tarifPajak.id })
        .from(tarifPajak)
        .where(
          and(
            isNull(tarifPajak.klienId),
            eq(tarifPajak.jenis, seed.jenis),
            eq(tarifPajak.berlakuDari, "2025-01-01"),
          ),
        )
        .limit(1);
      if (!existing) {
        await db.insert(tarifPajak).values({
          klienId: null,
          jenis: seed.jenis,
          berlakuDari: "2025-01-01",
          berlakuSampai: null,
          tarifPersen: seed.tarifPersen,
          parameter: null,
          createdBy: auditId,
          updatedBy: auditId,
        });
        tarifDibuat += 1;
      }
    }
    console.log(`Seed tarif_pajak: ${tarifDibuat} dibuat, ${TARIF_SEEDS.length - tarifDibuat} dilewati`);
  } finally {
    await pool.end();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
