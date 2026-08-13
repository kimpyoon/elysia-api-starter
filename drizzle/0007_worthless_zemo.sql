-- Existing clients have no trustworthy owner to backfill. Recreate them after this migration.
DELETE FROM "api_clients";--> statement-breakpoint
ALTER TABLE "api_clients" ADD COLUMN "owner_user_id" uuid NOT NULL;--> statement-breakpoint
ALTER TABLE "api_clients" ADD CONSTRAINT "api_clients_owner_user_id_users_id_fk" FOREIGN KEY ("owner_user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
