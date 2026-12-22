ALTER TABLE "batch_impor" DROP CONSTRAINT "batch_impor_jenis_check";--> statement-breakpoint
ALTER TABLE "tarif_pajak" ADD COLUMN "batch_impor_id" uuid;--> statement-breakpoint
ALTER TABLE "tarif_pajak" ADD CONSTRAINT "tarif_pajak_batch_impor_id_batch_impor_id_fk" FOREIGN KEY ("batch_impor_id") REFERENCES "public"."batch_impor"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "tarif_pajak_batch_impor_idx" ON "tarif_pajak" USING btree ("batch_impor_id");--> statement-breakpoint
ALTER TABLE "batch_impor" ADD CONSTRAINT "batch_impor_jenis_check" CHECK ("batch_impor"."jenis_file" in ('klien', 'akun', 'tarif'));