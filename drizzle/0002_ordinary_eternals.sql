CREATE TABLE "batch_impor" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"klien_id" uuid,
	"jenis_file" varchar(32) NOT NULL,
	"nama_file_asli" varchar(260) NOT NULL,
	"status" varchar(20) DEFAULT 'diproses' NOT NULL,
	"jumlah_baris" integer DEFAULT 0 NOT NULL,
	"jumlah_ditolak" integer DEFAULT 0 NOT NULL,
	"laporan" jsonb,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "batch_impor_jenis_check" CHECK ("batch_impor"."jenis_file" in ('klien', 'akun')),
	CONSTRAINT "batch_impor_status_check" CHECK ("batch_impor"."status" in ('diproses', 'ter-commit', 'gagal'))
);
--> statement-breakpoint
ALTER TABLE "akun" ADD COLUMN "batch_impor_id" uuid;--> statement-breakpoint
ALTER TABLE "klien" ADD COLUMN "batch_impor_id" uuid;--> statement-breakpoint
ALTER TABLE "batch_impor" ADD CONSTRAINT "batch_impor_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "batch_impor_klien_status_idx" ON "batch_impor" USING btree ("klien_id","status");--> statement-breakpoint
ALTER TABLE "akun" ADD CONSTRAINT "akun_batch_impor_id_batch_impor_id_fk" FOREIGN KEY ("batch_impor_id") REFERENCES "public"."batch_impor"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "klien" ADD CONSTRAINT "klien_batch_impor_id_batch_impor_id_fk" FOREIGN KEY ("batch_impor_id") REFERENCES "public"."batch_impor"("id") ON DELETE set null ON UPDATE no action;