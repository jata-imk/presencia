ALTER TABLE "image_generations" ADD COLUMN "origin" text DEFAULT 'card' NOT NULL;--> statement-breakpoint
ALTER TABLE "image_generations" ADD COLUMN "style" text;--> statement-breakpoint
CREATE UNIQUE INDEX "image_generations_suelta_en_vuelo" ON "image_generations" USING btree ("user_id") WHERE "image_generations"."origin" = 'library' and "image_generations"."status" = 'pending';--> statement-breakpoint
ALTER TABLE "image_generations" ADD CONSTRAINT "image_generations_origin" CHECK ("image_generations"."origin" IN ('card', 'library'));