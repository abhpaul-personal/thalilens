ALTER TABLE "meals" ADD COLUMN "estimate_method" text DEFAULT 'model' NOT NULL;--> statement-breakpoint
ALTER TABLE "meals" ADD COLUMN "breakdown" jsonb;--> statement-breakpoint
ALTER TABLE "signups" DROP COLUMN "age_band";