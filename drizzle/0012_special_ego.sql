CREATE TABLE "skipped_meals" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tester_id" uuid NOT NULL,
	"date" date NOT NULL,
	"slot" text NOT NULL,
	"reason" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "day_status" ADD COLUMN "is_fasting" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "meals" ADD COLUMN "is_late" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "meals" ADD COLUMN "hours_late" real;--> statement-breakpoint
ALTER TABLE "signups" ADD COLUMN "src" text;--> statement-breakpoint
ALTER TABLE "testers" ADD COLUMN "usual_slots" jsonb;--> statement-breakpoint
ALTER TABLE "skipped_meals" ADD CONSTRAINT "skipped_meals_tester_id_testers_id_fk" FOREIGN KEY ("tester_id") REFERENCES "public"."testers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "skipped_meals_tester_date_slot_idx" ON "skipped_meals" USING btree ("tester_id","date","slot");