CREATE TABLE "client_scopes" (
	"client_id" uuid NOT NULL,
	"scope" text NOT NULL,
	CONSTRAINT "client_scopes_client_id_scope_pk" PRIMARY KEY("client_id","scope")
);
--> statement-breakpoint
ALTER TABLE "api_keys" ALTER COLUMN "id" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "api_keys" ADD COLUMN "created_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "client_scopes" ADD CONSTRAINT "client_scopes_client_id_api_clients_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."api_clients"("id") ON DELETE cascade ON UPDATE no action;