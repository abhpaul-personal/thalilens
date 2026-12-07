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
} from "drizzle-orm/pg-core";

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

export const dayStatus = pgTable("day_status", {
  id: uuid("id").primaryKey().defaultRandom(),
  testerId: uuid("tester_id")
    .notNull()
    .references(() => testers.id),
  date: date("date").notNull(),
  finishedEarly: boolean("finished_early").notNull().default(false),
  reportViewedAt: timestamp("report_viewed_at", { withTimezone: true }),
  waterNotSent: boolean("water_not_sent").notNull().default(true),
  activityNotSent: boolean("activity_not_sent").notNull().default(true),
});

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
  question: jsonb("question").$type<{ text: string; options: string[] } | null>(),
  answer: text("answer"),
  pickedOption: text("picked_option"),
  corrected: boolean("corrected").notNull().default(false),
  loggedBy: text("logged_by").notNull().default("tester"),
  isPractice: boolean("is_practice").notNull().default(false),
  openedAt: timestamp("opened_at", { withTimezone: true }).notNull().defaultNow(),
  closedAt: timestamp("closed_at", { withTimezone: true }),
});
