ALTER TYPE "public"."ai_task_kind" ADD VALUE 'memory_summary' BEFORE 'content_digest';--> statement-breakpoint
CREATE TABLE "memory_summaries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"folder_id" uuid,
	"sections" jsonb NOT NULL,
	"entry_ids" uuid[] NOT NULL,
	"written_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "memory_summaries_screen" UNIQUE NULLS NOT DISTINCT("user_id","folder_id")
);
--> statement-breakpoint
ALTER TABLE "memory_summaries" ADD CONSTRAINT "memory_summaries_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "memory_summaries" ADD CONSTRAINT "memory_summaries_folder_id_folders_id_fk" FOREIGN KEY ("folder_id") REFERENCES "public"."folders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
-- RLS (ADR-003, patrón de 0060). Sin worker_scan: solo se escribe y se lee con
-- la pantalla abierta, y se borra con sus entradas.
ALTER TABLE "memory_summaries" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "memory_summaries" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY tenant_isolation ON "memory_summaries"
  USING ("user_id" = current_setting('app.user_id')::uuid);
