CREATE TABLE "assistant_actions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"chat_id" uuid NOT NULL,
	"request_key" text NOT NULL,
	"app" text,
	"action" text NOT NULL,
	"data" jsonb NOT NULL,
	"title" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"result" text,
	"authorized_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"started_at" timestamp with time zone,
	"settled_at" timestamp with time zone,
	CONSTRAINT "assistant_actions_status" CHECK ("assistant_actions"."status" IN ('pending', 'running', 'done', 'failed', 'unknown', 'declined')),
	CONSTRAINT "assistant_actions_authorized_by" CHECK ("assistant_actions"."authorized_by" IN ('button', 'reply', 'always'))
);
--> statement-breakpoint
CREATE TABLE "tool_permissions" (
	"user_id" uuid NOT NULL,
	"tool_key" text NOT NULL,
	"mode" text NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "tool_permissions_user_id_tool_key_pk" PRIMARY KEY("user_id","tool_key"),
	CONSTRAINT "tool_permissions_mode" CHECK ("tool_permissions"."mode" IN ('always', 'ask', 'never'))
);
--> statement-breakpoint
ALTER TABLE "assistant_actions" ADD CONSTRAINT "assistant_actions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assistant_actions" ADD CONSTRAINT "assistant_actions_chat_id_chats_id_fk" FOREIGN KEY ("chat_id") REFERENCES "public"."chats"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tool_permissions" ADD CONSTRAINT "tool_permissions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "assistant_actions_request" ON "assistant_actions" USING btree ("chat_id","request_key");--> statement-breakpoint
-- RLS (ADR-003, patrón de 0078). Sin worker_scan: ningún cron busca estas filas.
ALTER TABLE "assistant_actions" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "assistant_actions" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY tenant_isolation ON "assistant_actions"
  USING ("user_id" = current_setting('app.user_id')::uuid);
--> statement-breakpoint
ALTER TABLE "tool_permissions" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "tool_permissions" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY tenant_isolation ON "tool_permissions"
  USING ("user_id" = current_setting('app.user_id')::uuid);
