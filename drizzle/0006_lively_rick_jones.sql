ALTER TABLE "testers" ADD COLUMN "start_date" date;--> statement-breakpoint
-- Existing testers predate per-tester rolling windows (B6); give them the
-- original fixed test start so their day counter and practice boundary
-- keep behaving exactly as before this migration.
UPDATE "testers" SET "start_date" = '2026-12-11' WHERE "start_date" IS NULL;