CREATE TABLE "chat_shares" (
	"chat_id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"token" text NOT NULL,
	"content" jsonb NOT NULL,
	"files" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chat_shares_token_format" CHECK ("chat_shares"."token" ~ '^[A-Za-z0-9_-]{43}$')
);
--> statement-breakpoint
ALTER TABLE "chat_shares" ADD CONSTRAINT "chat_shares_chat_id_chats_id_fk" FOREIGN KEY ("chat_id") REFERENCES "public"."chats"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chat_shares" ADD CONSTRAINT "chat_shares_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "chat_shares_token" ON "chat_shares" USING btree ("token");--> statement-breakpoint
CREATE INDEX "chat_shares_by_user" ON "chat_shares" USING btree ("user_id","updated_at");--> statement-breakpoint
-- RLS (ADR-003). Sin worker_scan: ningún cron busca estas filas.
ALTER TABLE "chat_shares" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "chat_shares" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY tenant_isolation ON "chat_shares"
  USING ("user_id" = current_setting('app.user_id')::uuid);
--> statement-breakpoint
-- La página pública (ADR-034): solo leer, y solo la fila del token que se pidió
-- (DbService.runWithShareToken). Sin fijarlo vale null o '', y el check del
-- token no admite ninguno de los dos.
CREATE POLICY public_link ON "chat_shares"
  FOR SELECT
  USING ("token" = current_setting('app.share_token', true));
