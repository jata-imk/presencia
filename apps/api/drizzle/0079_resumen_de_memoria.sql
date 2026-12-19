CREATE TYPE "public"."memory_entry_source" AS ENUM('inferred', 'creator');--> statement-breakpoint
CREATE TYPE "public"."memory_entry_status" AS ENUM('active', 'superseded', 'removed');--> statement-breakpoint
ALTER TYPE "public"."ai_task_kind" ADD VALUE 'memory_distill' BEFORE 'content_digest';--> statement-breakpoint
CREATE TABLE "memory_entries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"folder_id" uuid,
	"section" text NOT NULL,
	"text" text NOT NULL,
	"source" "memory_entry_source" NOT NULL,
	"status" "memory_entry_status" DEFAULT 'active' NOT NULL,
	"source_chat_id" uuid,
	"replaced_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"ended_at" timestamp with time zone,
	CONSTRAINT "memory_entries_ended" CHECK (("memory_entries"."status" = 'active') = ("memory_entries"."ended_at" IS NULL))
);
--> statement-breakpoint
ALTER TABLE "chats" ADD COLUMN "memory_distilled_through" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "memory_entries" ADD CONSTRAINT "memory_entries_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "memory_entries" ADD CONSTRAINT "memory_entries_folder_id_folders_id_fk" FOREIGN KEY ("folder_id") REFERENCES "public"."folders"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "memory_entries" ADD CONSTRAINT "memory_entries_source_chat_id_chats_id_fk" FOREIGN KEY ("source_chat_id") REFERENCES "public"."chats"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "memory_entries" ADD CONSTRAINT "memory_entries_replaced_by_memory_entries_id_fk" FOREIGN KEY ("replaced_by") REFERENCES "public"."memory_entries"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "memory_entries_user" ON "memory_entries" USING btree ("user_id","status");--> statement-breakpoint
CREATE INDEX "memory_entries_chat" ON "memory_entries" USING btree ("source_chat_id");--> statement-breakpoint
CREATE INDEX "memory_entries_folder" ON "memory_entries" USING btree ("folder_id");--> statement-breakpoint
CREATE INDEX "memory_entries_ended_at" ON "memory_entries" USING btree ("ended_at") WHERE "memory_entries"."ended_at" IS NOT NULL;--> statement-breakpoint
-- RLS (ADR-003, patrón de 0055).
ALTER TABLE "memory_entries" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "memory_entries" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY tenant_isolation ON "memory_entries"
  USING ("user_id" = current_setting('app.user_id')::uuid);
--> statement-breakpoint
-- El cron `memory.cleanup` busca, de quien sea, lo que terminó hace más de 30
-- días (MEMORY_HISTORY_DAYS): solo SELECT, solo con el centinela nil y solo esas
-- filas, nunca una entrada vigente. El borrado entra por runWithTenant.
CREATE POLICY worker_scan ON "memory_entries"
  FOR SELECT TO presencia_app
  USING (
    current_setting('app.user_id', true) = '00000000-0000-0000-0000-000000000000'
    AND "ended_at" < now() - interval '30 days'
  );
