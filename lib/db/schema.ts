import {
  pgTable,
  text,
  timestamp,
  boolean,
  jsonb,
  uuid,
  date,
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
