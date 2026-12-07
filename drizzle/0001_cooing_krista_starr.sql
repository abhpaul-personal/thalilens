CREATE TABLE "meals" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tester_id" uuid NOT NULL,
	"date" date NOT NULL,
	"slot" text NOT NULL,
	"items" jsonb NOT NULL,
	"kcal_low" integer NOT NULL,
	"kcal_high" integer NOT NULL,
	"kcal_best" integer NOT NULL,
	"protein_low" real NOT NULL,
	"protein_high" real NOT NULL,
	"carbs_low" real NOT NULL,
	"carbs_high" real NOT NULL,
	"fibre_low" real NOT NULL,
	"fibre_high" real NOT NULL,
	"confidence" real NOT NULL,
	"confidence_reasons" jsonb,
	"question" jsonb,
	"answer" text,
	"picked_option" text,
	"corrected" boolean DEFAULT false NOT NULL,
	"logged_by" text DEFAULT 'tester' NOT NULL,
	"is_practice" boolean DEFAULT false NOT NULL,
	"opened_at" timestamp with time zone DEFAULT now() NOT NULL,
	"closed_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "meals" ADD CONSTRAINT "meals_tester_id_testers_id_fk" FOREIGN KEY ("tester_id") REFERENCES "public"."testers"("id") ON DELETE no action ON UPDATE no action;