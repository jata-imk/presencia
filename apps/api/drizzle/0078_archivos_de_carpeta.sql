CREATE TABLE "folder_files" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"folder_id" uuid NOT NULL,
	"asset_id" uuid,
	"kind" "attachment_kind" NOT NULL,
	"filename" text NOT NULL,
	"mime_type" text NOT NULL,
	"size_bytes" bigint NOT NULL,
	"storage_key" text,
	"pages" integer,
	"scanned" boolean DEFAULT false NOT NULL,
	"extracted_text" text,
	"truncated" boolean DEFAULT false NOT NULL,
	"description" text,
	"described_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "folder_files_one_source" CHECK (("folder_files"."asset_id" IS NULL) <> ("folder_files"."storage_key" IS NULL))
);
--> statement-breakpoint
ALTER TABLE "folder_files" ADD CONSTRAINT "folder_files_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "folder_files" ADD CONSTRAINT "folder_files_folder_id_folders_id_fk" FOREIGN KEY ("folder_id") REFERENCES "public"."folders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "folder_files" ADD CONSTRAINT "folder_files_asset_id_assets_id_fk" FOREIGN KEY ("asset_id") REFERENCES "public"."assets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "folder_files_folder_asset" ON "folder_files" USING btree ("folder_id","asset_id");--> statement-breakpoint
CREATE INDEX "folder_files_by_asset" ON "folder_files" USING btree ("asset_id");--> statement-breakpoint
-- RLS (ADR-003, patrón de 0055). Sin política worker_scan: ningún cron busca
-- estas filas, y el job que las describe entra con su tenant.
ALTER TABLE "folder_files" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "folder_files" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY tenant_isolation ON "folder_files"
  USING ("user_id" = current_setting('app.user_id')::uuid);
