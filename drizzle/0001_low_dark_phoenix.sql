CREATE TABLE "akun" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"klien_id" uuid NOT NULL,
	"kode" varchar(32) NOT NULL,
	"nama" varchar(200) NOT NULL,
	"tipe" varchar(20) NOT NULL,
	"saldo_normal" varchar(10),
	"induk_id" uuid,
	"aktif" boolean DEFAULT true NOT NULL,
	"baris_nrc_id" uuid,
	"baris_lr_id" uuid,
	"baris_nrc_pajak_id" uuid,
	"baris_lr_pajak_id" uuid,
	"created_by" uuid,
	"updated_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "akun_tipe_check" CHECK ("akun"."tipe" in ('aset', 'hutang', 'modal', 'pendapatan', 'hpp', 'biaya', 'grup', 'ikhtisar')),
	CONSTRAINT "akun_saldo_normal_check" CHECK ("akun"."saldo_normal" is null or "akun"."saldo_normal" in ('debet', 'kredit'))
);
--> statement-breakpoint
CREATE TABLE "baris_laporan" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"klien_id" uuid NOT NULL,
	"jenis" varchar(20) NOT NULL,
	"kode" varchar(32) NOT NULL,
	"nama" varchar(200) NOT NULL,
	"urutan" integer DEFAULT 0 NOT NULL,
	"induk_id" uuid,
	"perlakuan" varchar(24) DEFAULT 'lainnya' NOT NULL,
	"created_by" uuid,
	"updated_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "baris_laporan_jenis_check" CHECK ("baris_laporan"."jenis" in ('nrc', 'lr', 'nrc_pajak', 'lr_pajak')),
	CONSTRAINT "baris_laporan_perlakuan_check" CHECK ("baris_laporan"."perlakuan" in ('aset', 'hutang_modal', 'pendapatan', 'hpp', 'biaya', 'subtotal', 'lainnya'))
);
--> statement-breakpoint
CREATE TABLE "klien" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"nama" varchar(200) NOT NULL,
	"npwp" varchar(32),
	"jenis_wp" varchar(20) NOT NULL,
	"bentuk_usaha" varchar(80),
	"industri" varchar(80),
	"alamat" text,
	"aktif" boolean DEFAULT true NOT NULL,
	"created_by" uuid,
	"updated_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "klien_jenis_wp_check" CHECK ("klien"."jenis_wp" in ('badan', 'orang_pribadi'))
);
--> statement-breakpoint
CREATE TABLE "periode_buku" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"klien_id" uuid NOT NULL,
	"nama" varchar(120) NOT NULL,
	"tanggal_mulai" date NOT NULL,
	"tanggal_akhir" date NOT NULL,
	"status" varchar(20) DEFAULT 'draft' NOT NULL,
	"created_by" uuid,
	"updated_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "periode_buku_status_check" CHECK ("periode_buku"."status" in ('draft', 'review', 'terkunci')),
	CONSTRAINT "periode_buku_tanggal_check" CHECK ("periode_buku"."tanggal_akhir" >= "periode_buku"."tanggal_mulai")
);
--> statement-breakpoint
CREATE TABLE "saldo_awal_akun" (
	"periode_id" uuid NOT NULL,
	"akun_id" uuid NOT NULL,
	"debet" numeric(19, 2) DEFAULT '0' NOT NULL,
	"kredit" numeric(19, 2) DEFAULT '0' NOT NULL,
	CONSTRAINT "saldo_awal_akun_periode_id_akun_id_pk" PRIMARY KEY("periode_id","akun_id"),
	CONSTRAINT "saldo_awal_akun_nilai_check" CHECK ("saldo_awal_akun"."debet" >= 0 and "saldo_awal_akun"."kredit" >= 0 and ("saldo_awal_akun"."debet" = 0 or "saldo_awal_akun"."kredit" = 0))
);
--> statement-breakpoint
CREATE TABLE "tarif_pajak" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"klien_id" uuid,
	"jenis" varchar(32) NOT NULL,
	"berlaku_dari" date NOT NULL,
	"berlaku_sampai" date,
	"tarif_persen" numeric(7, 4) NOT NULL,
	"parameter" jsonb,
	"created_by" uuid,
	"updated_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "tarif_pajak_jenis_check" CHECK ("tarif_pajak"."jenis" in ('pph21_tetap', 'pph21_tidak_tetap', 'pph21_tenaga_ahli', 'pph22', 'pph23', 'pph25', 'pph26', 'pph4_2_final', 'final_umkm', 'pph_badan', 'ptkp', 'tarif_progresif_op')),
	CONSTRAINT "tarif_pajak_rentang_check" CHECK ("tarif_pajak"."berlaku_sampai" is null or "tarif_pajak"."berlaku_sampai" >= "tarif_pajak"."berlaku_dari")
);
--> statement-breakpoint
ALTER TABLE "akun" ADD CONSTRAINT "akun_klien_id_klien_id_fk" FOREIGN KEY ("klien_id") REFERENCES "public"."klien"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "akun" ADD CONSTRAINT "akun_induk_id_akun_id_fk" FOREIGN KEY ("induk_id") REFERENCES "public"."akun"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "akun" ADD CONSTRAINT "akun_baris_nrc_id_baris_laporan_id_fk" FOREIGN KEY ("baris_nrc_id") REFERENCES "public"."baris_laporan"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "akun" ADD CONSTRAINT "akun_baris_lr_id_baris_laporan_id_fk" FOREIGN KEY ("baris_lr_id") REFERENCES "public"."baris_laporan"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "akun" ADD CONSTRAINT "akun_baris_nrc_pajak_id_baris_laporan_id_fk" FOREIGN KEY ("baris_nrc_pajak_id") REFERENCES "public"."baris_laporan"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "akun" ADD CONSTRAINT "akun_baris_lr_pajak_id_baris_laporan_id_fk" FOREIGN KEY ("baris_lr_pajak_id") REFERENCES "public"."baris_laporan"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "akun" ADD CONSTRAINT "akun_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "akun" ADD CONSTRAINT "akun_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "baris_laporan" ADD CONSTRAINT "baris_laporan_klien_id_klien_id_fk" FOREIGN KEY ("klien_id") REFERENCES "public"."klien"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "baris_laporan" ADD CONSTRAINT "baris_laporan_induk_id_baris_laporan_id_fk" FOREIGN KEY ("induk_id") REFERENCES "public"."baris_laporan"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "baris_laporan" ADD CONSTRAINT "baris_laporan_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "baris_laporan" ADD CONSTRAINT "baris_laporan_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "klien" ADD CONSTRAINT "klien_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "klien" ADD CONSTRAINT "klien_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "periode_buku" ADD CONSTRAINT "periode_buku_klien_id_klien_id_fk" FOREIGN KEY ("klien_id") REFERENCES "public"."klien"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "periode_buku" ADD CONSTRAINT "periode_buku_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "periode_buku" ADD CONSTRAINT "periode_buku_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "saldo_awal_akun" ADD CONSTRAINT "saldo_awal_akun_periode_id_periode_buku_id_fk" FOREIGN KEY ("periode_id") REFERENCES "public"."periode_buku"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "saldo_awal_akun" ADD CONSTRAINT "saldo_awal_akun_akun_id_akun_id_fk" FOREIGN KEY ("akun_id") REFERENCES "public"."akun"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tarif_pajak" ADD CONSTRAINT "tarif_pajak_klien_id_klien_id_fk" FOREIGN KEY ("klien_id") REFERENCES "public"."klien"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tarif_pajak" ADD CONSTRAINT "tarif_pajak_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tarif_pajak" ADD CONSTRAINT "tarif_pajak_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "akun_klien_kode_unique" ON "akun" USING btree ("klien_id","kode");--> statement-breakpoint
CREATE INDEX "akun_klien_induk_idx" ON "akun" USING btree ("klien_id","induk_id");--> statement-breakpoint
CREATE UNIQUE INDEX "baris_laporan_kode_unique" ON "baris_laporan" USING btree ("klien_id","jenis","kode");--> statement-breakpoint
CREATE INDEX "baris_laporan_urutan_idx" ON "baris_laporan" USING btree ("klien_id","jenis","urutan");--> statement-breakpoint
CREATE UNIQUE INDEX "klien_npwp_unique" ON "klien" USING btree ("npwp");--> statement-breakpoint
CREATE UNIQUE INDEX "periode_buku_klien_mulai_unique" ON "periode_buku" USING btree ("klien_id","tanggal_mulai");--> statement-breakpoint
CREATE INDEX "tarif_pajak_index" ON "tarif_pajak" USING btree ("klien_id","jenis","berlaku_dari");