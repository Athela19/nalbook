import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: varchar("email", { length: 320 }).notNull().unique(),
  name: varchar("name", { length: 160 }).notNull(),
  passwordHash: text("password_hash").notNull(),
  role: varchar("role", { length: 32 }).notNull().default("admin"),
  isActive: boolean("is_active").notNull().default(true),

  refreshTokenHash: text("refresh_token_hash"),
  refreshTokenPrevHash: text("refresh_token_prev_hash"),
  refreshTokenPrevRotatedAt: timestamp("refresh_token_prev_rotated_at", {
    withTimezone: true,
  }),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at", {
    withTimezone: true,
  }),

  failedLoginCount: integer("failed_login_count").notNull().default(0),
  lockedUntil: timestamp("locked_until", { withTimezone: true }),
  lastLoginAt: timestamp("last_login_at", { withTimezone: true }),

  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export type User = typeof users.$inferSelect;

export const batchImpor = pgTable(
  "batch_impor",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    klienId: uuid("klien_id"),
    jenisFile: varchar("jenis_file", { length: 32 }).notNull(),
    namaFileAsli: varchar("nama_file_asli", { length: 260 }).notNull(),
    status: varchar("status", { length: 20 }).notNull().default("diproses"),
    jumlahBaris: integer("jumlah_baris").notNull().default(0),
    jumlahDitolak: integer("jumlah_ditolak").notNull().default(0),
    laporan: jsonb("laporan"),
    createdBy: uuid("created_by").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    check(
      "batch_impor_jenis_check",
      sql`${t.jenisFile} in ('klien', 'akun', 'tarif')`,
    ),
    check(
      "batch_impor_status_check",
      sql`${t.status} in ('diproses', 'ter-commit', 'gagal')`,
    ),
    index("batch_impor_klien_status_idx").on(t.klienId, t.status),
  ],
);


export const klien = pgTable(
  "klien",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    nama: varchar("nama", { length: 200 }).notNull(),
    npwp: varchar("npwp", { length: 32 }),
    jenisWp: varchar("jenis_wp", { length: 20 }).notNull(),
    bentukUsaha: varchar("bentuk_usaha", { length: 80 }),
    industri: varchar("industri", { length: 80 }),
    alamat: text("alamat"),
    aktif: boolean("aktif").notNull().default(true),
    batchImporId: uuid("batch_impor_id").references(() => batchImpor.id, {
      onDelete: "set null",
    }),
    createdBy: uuid("created_by").references(() => users.id, {
      onDelete: "set null",
    }),
    updatedBy: uuid("updated_by").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    check("klien_jenis_wp_check", sql`${t.jenisWp} in ('badan', 'orang_pribadi')`),
    uniqueIndex("klien_npwp_unique").on(t.npwp),
  ],
);

export type Klien = typeof klien.$inferSelect;

export const periodeBuku = pgTable(
  "periode_buku",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    klienId: uuid("klien_id")
      .notNull()
      .references(() => klien.id, { onDelete: "cascade" }),
    nama: varchar("nama", { length: 120 }).notNull(),
    tanggalMulai: date("tanggal_mulai").notNull(),
    tanggalAkhir: date("tanggal_akhir").notNull(),
    status: varchar("status", { length: 20 }).notNull().default("draft"),
    createdBy: uuid("created_by").references(() => users.id, {
      onDelete: "set null",
    }),
    updatedBy: uuid("updated_by").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    check(
      "periode_buku_status_check",
      sql`${t.status} in ('draft', 'review', 'terkunci')`,
    ),
    check(
      "periode_buku_tanggal_check",
      sql`${t.tanggalAkhir} >= ${t.tanggalMulai}`,
    ),
    uniqueIndex("periode_buku_klien_mulai_unique").on(
      t.klienId,
      t.tanggalMulai,
    ),
  ],
);

export type PeriodeBuku = typeof periodeBuku.$inferSelect;

export const barisLaporan = pgTable(
  "baris_laporan",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    klienId: uuid("klien_id")
      .notNull()
      .references(() => klien.id, { onDelete: "cascade" }),
    jenis: varchar("jenis", { length: 20 }).notNull(),
    kode: varchar("kode", { length: 32 }).notNull(),
    nama: varchar("nama", { length: 200 }).notNull(),
    urutan: integer("urutan").notNull().default(0),
    indukId: uuid("induk_id").references((): AnyPgColumn => barisLaporan.id, {
      onDelete: "set null",
    }),
    perlakuan: varchar("perlakuan", { length: 24 }).notNull().default("lainnya"),
    createdBy: uuid("created_by").references(() => users.id, {
      onDelete: "set null",
    }),
    updatedBy: uuid("updated_by").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    check(
      "baris_laporan_jenis_check",
      sql`${t.jenis} in ('nrc', 'lr', 'nrc_pajak', 'lr_pajak')`,
    ),
    check(
      "baris_laporan_perlakuan_check",
      sql`${t.perlakuan} in ('aset', 'hutang_modal', 'pendapatan', 'hpp', 'biaya', 'subtotal', 'lainnya')`,
    ),
    uniqueIndex("baris_laporan_kode_unique").on(t.klienId, t.jenis, t.kode),
    index("baris_laporan_urutan_idx").on(t.klienId, t.jenis, t.urutan),
  ],
);

export const akun = pgTable(
  "akun",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    klienId: uuid("klien_id")
      .notNull()
      .references(() => klien.id, { onDelete: "cascade" }),
    kode: varchar("kode", { length: 32 }).notNull(),
    nama: varchar("nama", { length: 200 }).notNull(),
    tipe: varchar("tipe", { length: 20 }).notNull(),
    saldoNormal: varchar("saldo_normal", { length: 10 }),
    indukId: uuid("induk_id").references((): AnyPgColumn => akun.id, {
      onDelete: "set null",
    }),
    aktif: boolean("aktif").notNull().default(true),
    batchImporId: uuid("batch_impor_id").references(() => batchImpor.id, {
      onDelete: "set null",
    }),
    barisNrcId: uuid("baris_nrc_id").references(() => barisLaporan.id, {
      onDelete: "set null",
    }),
    barisLrId: uuid("baris_lr_id").references(() => barisLaporan.id, {
      onDelete: "set null",
    }),
    barisNrcPajakId: uuid("baris_nrc_pajak_id").references(
      () => barisLaporan.id,
      { onDelete: "set null" },
    ),
    barisLrPajakId: uuid("baris_lr_pajak_id").references(
      () => barisLaporan.id,
      { onDelete: "set null" },
    ),
    createdBy: uuid("created_by").references(() => users.id, {
      onDelete: "set null",
    }),
    updatedBy: uuid("updated_by").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    check(
      "akun_tipe_check",
      sql`${t.tipe} in ('aset', 'hutang', 'modal', 'pendapatan', 'hpp', 'biaya', 'grup', 'ikhtisar')`,
    ),
    check(
      "akun_saldo_normal_check",
      sql`${t.saldoNormal} is null or ${t.saldoNormal} in ('debet', 'kredit')`,
    ),
    uniqueIndex("akun_klien_kode_unique").on(t.klienId, t.kode),
    index("akun_klien_induk_idx").on(t.klienId, t.indukId),
  ],
);

export const tarifPajak = pgTable(
  "tarif_pajak",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    klienId: uuid("klien_id").references(() => klien.id, {
      onDelete: "cascade",
    }),
    jenis: varchar("jenis", { length: 32 }).notNull(),
    berlakuDari: date("berlaku_dari").notNull(),
    berlakuSampai: date("berlaku_sampai"),
    tarifPersen: numeric("tarif_persen", { precision: 7, scale: 4 }).notNull(),
    parameter: jsonb("parameter"),
    batchImporId: uuid("batch_impor_id").references(() => batchImpor.id, {
      onDelete: "set null",
    }),
    createdBy: uuid("created_by").references(() => users.id, {
      onDelete: "set null",
    }),
    updatedBy: uuid("updated_by").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    check(
      "tarif_pajak_jenis_check",
      sql`${t.jenis} in ('pph21_tetap', 'pph21_tidak_tetap', 'pph21_tenaga_ahli', 'pph22', 'pph23', 'pph25', 'pph26', 'pph4_2_final', 'final_umkm', 'pph_badan', 'ptkp', 'tarif_progresif_op')`,
    ),
    check(
      "tarif_pajak_rentang_check",
      sql`${t.berlakuSampai} is null or ${t.berlakuSampai} >= ${t.berlakuDari}`,
    ),
    index("tarif_pajak_index").on(t.klienId, t.jenis, t.berlakuDari),
    index("tarif_pajak_batch_impor_idx").on(t.batchImporId),
  ],
);

export const saldoAwalAkun = pgTable(
  "saldo_awal_akun",
  {
    periodeId: uuid("periode_id")
      .notNull()
      .references(() => periodeBuku.id, { onDelete: "cascade" }),
    akunId: uuid("akun_id")
      .notNull()
      .references(() => akun.id, { onDelete: "cascade" }),
    debet: numeric("debet", { precision: 19, scale: 2 }).notNull().default("0"),
    kredit: numeric("kredit", { precision: 19, scale: 2 })
      .notNull()
      .default("0"),
  },
  (t) => [
    primaryKey({ columns: [t.periodeId, t.akunId] }),
    check(
      "saldo_awal_akun_nilai_check",
      sql`${t.debet} >= 0 and ${t.kredit} >= 0 and (${t.debet} = 0 or ${t.kredit} = 0)`,
    ),
  ],
);

