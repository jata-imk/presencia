CREATE TYPE "public"."folder_memory_scope" AS ENUM('shared', 'folder');--> statement-breakpoint
ALTER TABLE "folders" ADD COLUMN "instructions" text;--> statement-breakpoint
ALTER TABLE "folders" ADD COLUMN "memory_scope" "folder_memory_scope" DEFAULT 'shared' NOT NULL;