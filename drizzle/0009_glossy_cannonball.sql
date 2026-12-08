ALTER TABLE "signups" ADD COLUMN "whatsapp_number" text;--> statement-breakpoint
ALTER TABLE "signups" ADD COLUMN "city" text;--> statement-breakpoint
ALTER TABLE "signups" ADD COLUMN "phone_type" text;--> statement-breakpoint
ALTER TABLE "signups" ADD COLUMN "home_food" text;--> statement-breakpoint
ALTER TABLE "signups" ADD COLUMN "availability" text;--> statement-breakpoint
ALTER TABLE "signups" ADD COLUMN "how_heard" text;--> statement-breakpoint
ALTER TABLE "signups" ADD COLUMN "referred_by" text;--> statement-breakpoint
ALTER TABLE "signups" ADD COLUMN "contact_consent" boolean DEFAULT false NOT NULL;