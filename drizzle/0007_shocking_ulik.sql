CREATE TABLE "deposits" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tester_id" uuid NOT NULL,
	"status" text DEFAULT 'offered' NOT NULL,
	"offered_at" timestamp with time zone DEFAULT now() NOT NULL,
	"claimed_at" timestamp with time zone,
	"declined_at" timestamp with time zone,
	"confirmed_at" timestamp with time zone,
	"refund_requested_at" timestamp with time zone,
	"refunded_at" timestamp with time zone,
	CONSTRAINT "deposits_tester_id_unique" UNIQUE("tester_id")
);
--> statement-breakpoint
CREATE TABLE "dinner_checks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tester_id" uuid NOT NULL,
	"date" date NOT NULL,
	"meal_id" uuid,
	"counts" jsonb NOT NULL,
	"text" text DEFAULT '' NOT NULL,
	"inside_range" boolean,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "signups" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tester_id" uuid NOT NULL,
	"first_name" text NOT NULL,
	"age_band" text,
	"status" text DEFAULT 'added' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "signups_tester_id_unique" UNIQUE("tester_id")
);
--> statement-breakpoint
CREATE TABLE "survey_responses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tester_id" uuid NOT NULL,
	"answers" jsonb NOT NULL,
	"submitted_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "survey_responses_tester_id_unique" UNIQUE("tester_id")
);
--> statement-breakpoint
ALTER TABLE "testers" ADD COLUMN "include_in_results" boolean DEFAULT true NOT NULL;--> statement-breakpoint
-- Existing testers predate the include-in-results toggle (B5); apply the
-- same default rule the app uses for new testers (lib/data.ts
-- defaultIncludeInResults) so DEMO1/DEMO2 and Abhijit's own T0x codes don't
-- suddenly start counting in A6.
UPDATE "testers" SET "include_in_results" = false WHERE "code" IN ('DEMO1', 'DEMO2') OR "code" LIKE 'T0%';--> statement-breakpoint
ALTER TABLE "deposits" ADD CONSTRAINT "deposits_tester_id_testers_id_fk" FOREIGN KEY ("tester_id") REFERENCES "public"."testers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dinner_checks" ADD CONSTRAINT "dinner_checks_tester_id_testers_id_fk" FOREIGN KEY ("tester_id") REFERENCES "public"."testers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dinner_checks" ADD CONSTRAINT "dinner_checks_meal_id_meals_id_fk" FOREIGN KEY ("meal_id") REFERENCES "public"."meals"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "signups" ADD CONSTRAINT "signups_tester_id_testers_id_fk" FOREIGN KEY ("tester_id") REFERENCES "public"."testers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "survey_responses" ADD CONSTRAINT "survey_responses_tester_id_testers_id_fk" FOREIGN KEY ("tester_id") REFERENCES "public"."testers"("id") ON DELETE no action ON UPDATE no action;