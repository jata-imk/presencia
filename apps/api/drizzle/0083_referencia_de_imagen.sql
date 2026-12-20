ALTER TABLE "image_generations" ADD COLUMN "reference_use" text;--> statement-breakpoint
ALTER TABLE "image_generations" ADD COLUMN "reference_attachment_id" uuid;--> statement-breakpoint
ALTER TABLE "image_generations" ADD CONSTRAINT "image_generations_reference_attachment_id_message_attachments_id_fk" FOREIGN KEY ("reference_attachment_id") REFERENCES "public"."message_attachments"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "image_generations_reference" ON "image_generations" USING btree ("reference_attachment_id") WHERE "image_generations"."reference_attachment_id" is not null;--> statement-breakpoint
ALTER TABLE "image_generations" ADD CONSTRAINT "image_generations_reference_use" CHECK ("image_generations"."reference_use" IN ('edit', 'inspire'));