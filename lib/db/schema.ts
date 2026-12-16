import {
  pgTable,
  text,
  timestamp,
  boolean,
  jsonb,
  uuid,
  date,
  integer,
  real,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import type { MealEstimate } from "@/lib/ai/estimate";
import type { ResolvedItem } from "@/lib/nutrition";

export const testers = pgTable("testers", {
  id: uuid("id").primaryKey().defaultRandom(),
  code: text("code").notNull().unique(),
  firstName: text("first_name").notNull(),
  token: text("token").notNull().unique(),
  ageBand: text("age_band"),
  sex: text("sex"),
  weightKg: text("weight_kg"),
  goal: text("goal"),
  focusAreas: jsonb("focus_areas").$type<string[]>(),
  targets: jsonb("targets").$type<Record<string, number>>(),
  status: text("status").notNull().default("active"),
  // This tester's own day 1 (B6: rolling per-tester 7-day windows). Nullable
  // only until the first migration backfills existing testers.
  startDate: date("start_date"),
  // B5 item 4: whether A6 results counts this tester. Set explicitly at
  // creation (not just the column default) — DEMO1/DEMO2 and any code
  // starting with T0 (Abhijit's own internal test accounts) default to
  // false; every other tester defaults to true. Editable any time in A1.
  includeInResults: boolean("include_in_results").notNull().default(true),
  // Which slots this tester normally logs (T2 / About, "My usual meals").
  // Null means "all five" (the default) rather than storing every slug for
  // every tester — see lib/slots.ts's usualSlotsOrDefault.
  usualSlots: jsonb("usual_slots").$type<string[] | null>(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const consents = pgTable("consents", {
  id: uuid("id").primaryKey().defaultRandom(),
  testerId: uuid("tester_id")
    .notNull()
    .references(() => testers.id),
  textVersion: text("text_version").notNull(),
  agreedAt: timestamp("agreed_at", { withTimezone: true }).notNull().defaultNow(),
});

export const dayStatus = pgTable(
  "day_status",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    testerId: uuid("tester_id")
      .notNull()
      .references(() => testers.id),
    date: date("date").notNull(),
    finishedEarly: boolean("finished_early").notNull().default(false),
    reportViewedAt: timestamp("report_viewed_at", { withTimezone: true }),
    waterNotSent: boolean("water_not_sent").notNull().default(true),
    activityNotSent: boolean("activity_not_sent").notNull().default(true),
    waterMl: integer("water_ml").notNull().default(0),
    // "Fasting today" (one tap, Today). Suppresses calorie/protein/fibre
    // tips on this day's report and excuses the day from pass mark 1's
    // denominator (SPEC.md's late-logging/skip-meal section).
    isFasting: boolean("is_fasting").notNull().default(false),
  },
  (table) => [uniqueIndex("day_status_tester_date_idx").on(table.testerId, table.date)]
);

export const events = pgTable("events", {
  id: uuid("id").primaryKey().defaultRandom(),
  testerId: uuid("tester_id").references(() => testers.id),
  name: text("name").notNull(),
  props: jsonb("props"),
  at: timestamp("at", { withTimezone: true }).notNull().defaultNow(),
});

export const meals = pgTable("meals", {
  id: uuid("id").primaryKey().defaultRandom(),
  testerId: uuid("tester_id")
    .notNull()
    .references(() => testers.id),
  date: date("date").notNull(),
  slot: text("slot").notNull(),
  entryType: text("entry_type").notNull().default("photo"),
  // The estimate exactly as first logged (photo or described), kept
  // untouched even after refills overwrite items/kcalLow/etc below — needed
  // to compare photo-only vs. photo-plus-refills accuracy in B3.
  initialEstimate: jsonb("initial_estimate").$type<MealEstimate>().notNull(),
  items: jsonb("items").$type<
    { name: string; portion: string; cooking?: string }[]
  >().notNull(),
  kcalLow: integer("kcal_low").notNull(),
  kcalHigh: integer("kcal_high").notNull(),
  kcalBest: integer("kcal_best").notNull(),
  proteinLow: real("protein_low").notNull(),
  proteinHigh: real("protein_high").notNull(),
  carbsLow: real("carbs_low").notNull(),
  carbsHigh: real("carbs_high").notNull(),
  fibreLow: real("fibre_low").notNull(),
  fibreHigh: real("fibre_high").notNull(),
  confidence: real("confidence").notNull(),
  confidenceReasons: jsonb("confidence_reasons").$type<string[]>(),
  question: jsonb("question").$type<MealEstimate["question"]>(),
  // "model" = model estimated calories/macros directly (pre-accuracy-fix
  // meals, kept exactly as they were). "table" = the model only recognised
  // items/grams; calories and macros were calculated from
  // config/foods.json (see lib/nutrition.ts). Lets results compare the two.
  estimateMethod: text("estimate_method").notNull().default("model"),
  // Per-item food_id/grams/kcal breakdown, "table" method only — null for
  // "model" meals (and for "unknown" items the model's own fallback
  // numbers, not a table lookup). Powers the per-item breakdown shown on
  // the meal page and in A3, and lets refills/question-answers recalculate
  // instead of re-asking the model.
  breakdown: jsonb("breakdown").$type<ResolvedItem[] | null>(),
  answer: text("answer"),
  pickedOption: text("picked_option"),
  corrected: boolean("corrected").notNull().default(false),
  loggedBy: text("logged_by").notNull().default("tester"),
  isPractice: boolean("is_practice").notNull().default(false),
  // True when this entry was logged for a previous day (the late-logging
  // window: until the next day's REPORT_TIME). hoursLate is only set then,
  // measuring how many hours past that day's own REPORT_TIME it was added.
  isLate: boolean("is_late").notNull().default(false),
  hoursLate: real("hours_late"),
  openedAt: timestamp("opened_at", { withTimezone: true }).notNull().defaultNow(),
  closedAt: timestamp("closed_at", { withTimezone: true }),
});

export const refills = pgTable("refills", {
  id: uuid("id").primaryKey().defaultRandom(),
  testerId: uuid("tester_id")
    .notNull()
    .references(() => testers.id),
  mealId: uuid("meal_id")
    .notNull()
    .references(() => meals.id),
  text: text("text").notNull(),
  kcalLowBefore: integer("kcal_low_before").notNull(),
  kcalHighBefore: integer("kcal_high_before").notNull(),
  kcalBestBefore: integer("kcal_best_before").notNull(),
  kcalLowAfter: integer("kcal_low_after").notNull(),
  kcalHighAfter: integer("kcal_high_after").notNull(),
  kcalBestAfter: integer("kcal_best_after").notNull(),
  isLate: boolean("is_late").notNull().default(false),
  loggedBy: text("logged_by").notNull().default("tester"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const activities = pgTable("activities", {
  id: uuid("id").primaryKey().defaultRandom(),
  testerId: uuid("tester_id")
    .notNull()
    .references(() => testers.id),
  date: date("date").notNull(),
  type: text("type").notNull(),
  minutes: integer("minutes").notNull(),
  intensity: text("intensity").notNull(),
  steps: integer("steps"),
  kcalBurned: real("kcal_burned").notNull(),
  isRough: boolean("is_rough").notNull().default(false),
  loggedBy: text("logged_by").notNull().default("tester"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// Admin enters a known-reference calorie figure against a meal's estimate
// (B4 item 6) so accuracy can be checked against both the original
// initial_estimate and the current, possibly-refilled estimate.
export const spotChecks = pgTable("spot_checks", {
  id: uuid("id").primaryKey().defaultRandom(),
  testerId: uuid("tester_id")
    .notNull()
    .references(() => testers.id),
  mealId: uuid("meal_id")
    .notNull()
    .references(() => meals.id),
  referenceKcal: integer("reference_kcal").notNull(),
  source: text("source").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// T8 dinner check (B5), day 3 and day 6 of the tester's own window. mealId
// is nullable: the check can fire at 21:00 even when dinner was never
// logged, in which case there is nothing to compare against and A4 shows
// "no meal logged" instead of a range.
export const dinnerChecks = pgTable("dinner_checks", {
  id: uuid("id").primaryKey().defaultRandom(),
  testerId: uuid("tester_id")
    .notNull()
    .references(() => testers.id),
  date: date("date").notNull(),
  mealId: uuid("meal_id").references(() => meals.id),
  counts: jsonb("counts").$type<{
    roti: number;
    katoriDal: number;
    katoriSabzi: number;
    katoriRice: number;
    spoonGheeOrOil: number;
  }>().notNull(),
  text: text("text").notNull().default(""),
  // The admin's own confirmed yes/no (A4) — separate from the automatic
  // inside/outside-range read on the linked spot_checks row, which is only
  // a suggestion.
  insideRange: boolean("inside_range"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// T8 founding offer (B5), day 6. One row per tester, created the first time
// the card is shown (so "offered" counts are accurate even if the tester
// never taps a button), then updated as they respond and as the admin
// manages the real-world UPI payment.
export const deposits = pgTable("deposits", {
  id: uuid("id").primaryKey().defaultRandom(),
  testerId: uuid("tester_id")
    .notNull()
    .references(() => testers.id)
    .unique(),
  status: text("status").notNull().default("offered"),
  offeredAt: timestamp("offered_at", { withTimezone: true }).notNull().defaultNow(),
  claimedAt: timestamp("claimed_at", { withTimezone: true }),
  declinedAt: timestamp("declined_at", { withTimezone: true }),
  confirmedAt: timestamp("confirmed_at", { withTimezone: true }),
  refundRequestedAt: timestamp("refund_requested_at", { withTimezone: true }),
  refundedAt: timestamp("refunded_at", { withTimezone: true }),
  // The admin's own note on what they matched in their UPI app before
  // confirming receipt (a UTR, payer name, or similar) — not a third-party
  // verification, just a record for themselves. Set when confirming.
  reference: text("reference"),
});

// T8 survey (B5), day 8. One row per tester.
export const surveyResponses = pgTable("survey_responses", {
  id: uuid("id").primaryKey().defaultRandom(),
  testerId: uuid("tester_id")
    .notNull()
    .references(() => testers.id)
    .unique(),
  answers: jsonb("answers").$type<{
    reportUsefulness: number;
    hardestSlot: string;
    hardestSlotWhy: string;
    wouldPay: "Yes" | "Maybe" | "No";
    wouldPayWhy: string;
    usedRefills: "Yes easy" | "Yes but fiddly" | "No";
    changeFirst: string;
  }>().notNull(),
  submittedAt: timestamp("submitted_at", { withTimezone: true }).notNull().defaultNow(),
});

// A9: one row per /join submission (B5). Since /join creates the tester and
// signs them in immediately, every row starts "added" — the status is the
// admin's own follow-up tracking, not a pipeline gate.
export const signups = pgTable("signups", {
  id: uuid("id").primaryKey().defaultRandom(),
  testerId: uuid("tester_id")
    .notNull()
    .references(() => testers.id)
    .unique(),
  firstName: text("first_name").notNull(),
  // Age band is NOT stored here — testers.age_band is the single source of
  // truth (B5 follow-up: A9, A3 and targets all used to read different
  // copies of it and could drift). /join and the admin edit form write
  // straight to testers.age_band instead.
  // All of the below are required on /join going forward (except howHeard
  // and referredBy) but stay nullable here, same pattern as testers.sex /
  // testers.goal — enforced in app/join/actions.ts, not the schema, so
  // pre-existing rows (e.g. J01, signed up before these fields existed)
  // don't violate a NOT NULL constraint. The Today-page card in
  // components/MissingContactInfoCard.tsx backfills whatsappNumber and
  // ageBand specifically for those older rows.
  whatsappNumber: text("whatsapp_number"),
  city: text("city"),
  phoneType: text("phone_type"),
  homeFood: text("home_food"),
  availability: text("availability"),
  howHeard: text("how_heard"),
  referredBy: text("referred_by"),
  // Optional ?src= on /join (letters, numbers, dashes, max 20 chars) — a
  // simple campaign/source tag, validated and truncated in app/join/page.tsx
  // before it ever reaches here or the events table.
  src: text("src"),
  contactConsent: boolean("contact_consent").notNull().default(false),
  // Set whenever an admin saves the Edit details form (A9 / A3), so the UI
  // can show "Edited by admin on [date]" and tell tester-entered details
  // from admin-entered ones.
  adminEditedAt: timestamp("admin_edited_at", { withTimezone: true }),
  status: text("status").notNull().default("added"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// A tester-chosen "skip" for one slot on one date, with a reason (Skip a
// meal, SPEC.md). Logging a meal for the same tester/date/slot deletes the
// matching row (logging supersedes a skip) — see lib/data.ts's createMeal.
export const skippedMeals = pgTable(
  "skipped_meals",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    testerId: uuid("tester_id")
      .notNull()
      .references(() => testers.id),
    date: date("date").notNull(),
    slot: text("slot").notNull(),
    reason: text("reason").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("skipped_meals_tester_date_slot_idx").on(table.testerId, table.date, table.slot)]
);

// Not tester-scoped (one row per calendar date, across all testers), so it
// is intentionally NOT part of the tester delete batch in lib/data.ts.
export const digestLog = pgTable("digest_log", {
  id: uuid("id").primaryKey().defaultRandom(),
  date: date("date").notNull().unique(),
  sentAt: timestamp("sent_at", { withTimezone: true }).notNull().defaultNow(),
  status: text("status").notNull(),
});

// Part 6.3: 24h cache of each sample meal's real estimate, keyed by the
// sample's own id (not tester_id) — same reasoning as digest_log above, so
// it is intentionally NOT part of the tester delete batch.
export const sampleEstimateCache = pgTable("sample_estimate_cache", {
  id: uuid("id").primaryKey().defaultRandom(),
  sampleId: text("sample_id").notNull().unique(),
  estimate: jsonb("estimate").notNull(),
  breakdown: jsonb("breakdown").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
