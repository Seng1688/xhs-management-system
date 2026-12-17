CREATE TABLE "invitation_email_deliveries" (
	"invitation_id" uuid NOT NULL,
	"joiner_id" uuid NOT NULL,
	"visit_datetime" timestamp with time zone NOT NULL,
	"accepted_at" timestamp with time zone,
	CONSTRAINT "invitation_email_deliveries_pk" PRIMARY KEY("invitation_id","joiner_id","visit_datetime")
);
--> statement-breakpoint
CREATE TABLE "invitation_email_settings" (
	"id" text PRIMARY KEY NOT NULL,
	"enabled" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
ALTER TABLE "invitation_email_deliveries" ADD CONSTRAINT "invitation_email_deliveries_invitation_id_invitations_id_fk" FOREIGN KEY ("invitation_id") REFERENCES "public"."invitations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invitation_email_deliveries" ADD CONSTRAINT "invitation_email_deliveries_joiner_id_joiner_id_fk" FOREIGN KEY ("joiner_id") REFERENCES "public"."joiner"("id") ON DELETE cascade ON UPDATE no action;
