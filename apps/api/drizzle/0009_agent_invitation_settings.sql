CREATE TABLE "agent_invitation_settings" (
	"id" text PRIMARY KEY NOT NULL,
	"default_joiner_id" uuid
);
--> statement-breakpoint
ALTER TABLE "agent_invitation_settings" ADD CONSTRAINT "agent_invitation_settings_default_joiner_id_joiner_id_fk" FOREIGN KEY ("default_joiner_id") REFERENCES "public"."joiner"("id") ON DELETE set null ON UPDATE no action;