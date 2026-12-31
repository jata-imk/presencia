CREATE TABLE "app_connections" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"app" text NOT NULL,
	"provider_ref" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"account_label" text,
	"leftover_permission" boolean DEFAULT false NOT NULL,
	"connected_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "app_connections_one_per_app" UNIQUE("user_id","app"),
	CONSTRAINT "app_connections_status" CHECK ("app_connections"."status" in ('pending', 'active', 'expired', 'disconnecting', 'check_app'))
);
--> statement-breakpoint
ALTER TABLE "app_connections" ADD CONSTRAINT "app_connections_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "app_connections_provider_ref" ON "app_connections" USING btree ("provider_ref");--> statement-breakpoint
-- RLS (ADR-003). Sin worker_scan: el trabajo que termina una desconexión trae a
-- su usuario, y nadie más busca estas filas.
ALTER TABLE "app_connections" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "app_connections" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY tenant_isolation ON "app_connections"
  USING ("user_id" = current_setting('app.user_id')::uuid);
