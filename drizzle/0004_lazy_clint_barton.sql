CREATE TABLE "activities" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tester_id" uuid NOT NULL,
	"date" date NOT NULL,
	"type" text NOT NULL,
	"minutes" integer NOT NULL,
	"intensity" text NOT NULL,
	"steps" integer,
	"kcal_burned" real NOT NULL,
	"is_rough" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "refills" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tester_id" uuid NOT NULL,
	"meal_id" uuid NOT NULL,
	"text" text NOT NULL,
	"kcal_low_before" integer NOT NULL,
	"kcal_high_before" integer NOT NULL,
	"kcal_best_before" integer NOT NULL,
	"kcal_low_after" integer NOT NULL,
	"kcal_high_after" integer NOT NULL,
	"kcal_best_after" integer NOT NULL,
	"is_late" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "day_status" ADD COLUMN "water_ml" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "meals" ADD COLUMN "initial_estimate" jsonb;--> statement-breakpoint
-- Existing rows predate refills, so their current values are also their
-- initial (as-first-logged) values; backfill from those before enforcing
-- NOT NULL, since there is no refill history to reconstruct them from.
UPDATE "meals" SET "initial_estimate" = jsonb_build_object(
	'items', "items",
	'calories_range', jsonb_build_array("kcal_low", "kcal_high"),
	'calories_best', "kcal_best",
	'protein_g_range', jsonb_build_array("protein_low", "protein_high"),
	'carbs_g_range', jsonb_build_array("carbs_low", "carbs_high"),
	'fibre_g_range', jsonb_build_array("fibre_low", "fibre_high"),
	'confidence', "confidence",
	'confidence_reasons', coalesce("confidence_reasons", '[]'::jsonb),
	'question', "question",
	'top_guesses', null
) WHERE "initial_estimate" IS NULL;--> statement-breakpoint
ALTER TABLE "meals" ALTER COLUMN "initial_estimate" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "activities" ADD CONSTRAINT "activities_tester_id_testers_id_fk" FOREIGN KEY ("tester_id") REFERENCES "public"."testers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "refills" ADD CONSTRAINT "refills_tester_id_testers_id_fk" FOREIGN KEY ("tester_id") REFERENCES "public"."testers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "refills" ADD CONSTRAINT "refills_meal_id_meals_id_fk" FOREIGN KEY ("meal_id") REFERENCES "public"."meals"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "day_status_tester_date_idx" ON "day_status" USING btree ("tester_id","date");