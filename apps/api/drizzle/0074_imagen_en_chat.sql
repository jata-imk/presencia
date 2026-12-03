ALTER TABLE "image_generations" DROP CONSTRAINT "image_generations_origin";--> statement-breakpoint
ALTER TABLE "image_generations" ADD COLUMN "chat_id" uuid;--> statement-breakpoint
ALTER TABLE "image_generations" ADD COLUMN "request_id" uuid;--> statement-breakpoint
ALTER TABLE "image_generations" ADD CONSTRAINT "image_generations_chat_id_chats_id_fk" FOREIGN KEY ("chat_id") REFERENCES "public"."chats"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "image_generations_propuesta_en_vuelo" ON "image_generations" USING btree ("user_id","request_id") WHERE "image_generations"."origin" = 'chat' and "image_generations"."status" = 'pending';--> statement-breakpoint
CREATE INDEX "image_generations_chat" ON "image_generations" USING btree ("chat_id","request_id","created_at") WHERE "image_generations"."chat_id" is not null;--> statement-breakpoint
ALTER TABLE "image_generations" ADD CONSTRAINT "image_generations_chat_request" CHECK ("image_generations"."origin" <> 'chat' or "image_generations"."request_id" is not null);--> statement-breakpoint
ALTER TABLE "image_generations" ADD CONSTRAINT "image_generations_origin" CHECK ("image_generations"."origin" IN ('card', 'library', 'chat'));