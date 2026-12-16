CREATE TABLE "agent_default_joiners" (
	"settings_id" text NOT NULL,
	"joiner_id" uuid NOT NULL,
	CONSTRAINT "agent_default_joiners_settings_id_joiner_id_pk" PRIMARY KEY("settings_id","joiner_id")
);
--> statement-breakpoint
ALTER TABLE "agent_default_joiners" ADD CONSTRAINT "agent_default_joiners_joiner_id_joiner_id_fk" FOREIGN KEY ("joiner_id") REFERENCES "public"."joiner"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agent_default_joiners" ADD CONSTRAINT "agent_default_joiners_settings_fk" FOREIGN KEY ("settings_id") REFERENCES "public"."agent_invitation_settings"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
INSERT INTO "agent_default_joiners" ("settings_id", "joiner_id")
SELECT "id", "default_joiner_id"
FROM "agent_invitation_settings"
WHERE "default_joiner_id" IS NOT NULL;
