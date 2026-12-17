ALTER TABLE "invitation_email_deliveries" ADD COLUMN "retry_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "invitation_email_settings" ADD COLUMN "days_before" integer;--> statement-breakpoint
ALTER TABLE "invitation_email_settings" ADD COLUMN "send_time" time(0);--> statement-breakpoint
ALTER TABLE "invitation_email_settings" ADD COLUMN "schedule_active_since" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "invitations" ADD COLUMN "email_reminder_authorized" boolean DEFAULT false NOT NULL;--> statement-breakpoint
UPDATE "invitations" SET "email_reminder_authorized" = true;
