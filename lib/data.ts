import { db } from "@/lib/db";
import {
  testers,
  consents,
  dayStatus,
  events,
  meals,
  refills,
  activities,
  spotChecks,
  digestLog,
} from "@/lib/db/schema";
import { eq, and, gte, lte, lt, desc } from "drizzle-orm";
import { nanoid } from "nanoid";
import { computeTargets } from "@/lib/targets";
import { defaultStartDate, todayIST } from "@/lib/date";
import type { MealEstimate } from "@/lib/ai/estimate";

export const CONSENT_TEXT_VERSION = "v1-2026-12-05";

export async function listTesters() {
  return db.select().from(testers).orderBy(testers.createdAt);
}

export async function createTester(
  code: string,
  firstName: string,
  ageBand?: string,
  startDate?: string
) {
  const token = nanoid(22);
  const [row] = await db
    .insert(testers)
    .values({ code, firstName, token, ageBand, startDate: startDate ?? defaultStartDate(todayIST()) })
    .returning();
  return row;
}

export async function updateTesterStartDate(testerId: string, startDate: string) {
  const [row] = await db
    .update(testers)
    .set({ startDate })
    .where(eq(testers.id, testerId))
    .returning();
  return row;
}

// Generates the next sequential self-signup code (J01, J02, ...), distinct
// from admin-assigned codes like T07, so the two numbering schemes never collide.
export async function nextSignupCode(): Promise<string> {
  const all = await db.select({ code: testers.code }).from(testers);
  const used = new Set(all.map((t) => t.code));
  let n = 1;
  let candidate = `J${String(n).padStart(2, "0")}`;
  while (used.has(candidate)) {
    n += 1;
    candidate = `J${String(n).padStart(2, "0")}`;
  }
  return candidate;
}

export async function resetTesterToken(testerId: string) {
  const token = nanoid(22);
  const [row] = await db
    .update(testers)
    .set({ token })
    .where(eq(testers.id, testerId))
    .returning();
  return row;
}

export async function getTesterByToken(token: string) {
  const [row] = await db.select().from(testers).where(eq(testers.token, token));
  return row ?? null;
}

export async function getTesterById(id: string) {
  const [row] = await db.select().from(testers).where(eq(testers.id, id));
  return row ?? null;
}

export async function getTesterByCode(code: string) {
  const [row] = await db.select().from(testers).where(eq(testers.code, code));
  return row ?? null;
}

export async function getConsentForTester(testerId: string) {
  const [row] = await db.select().from(consents).where(eq(consents.testerId, testerId));
  return row ?? null;
}

export async function recordConsent(testerId: string) {
  await db.insert(consents).values({ testerId, textVersion: CONSENT_TEXT_VERSION });
}

export async function completeSetup(
  testerId: string,
  setup: {
    firstName: string;
    ageBand: string;
    sex: string;
    weightKg?: string;
    goal: string;
    focusAreas: string[];
  }
) {
  const targets = computeTargets(setup.sex, setup.goal);
  const [row] = await db
    .update(testers)
    .set({
      firstName: setup.firstName,
      ageBand: setup.ageBand,
      sex: setup.sex,
      weightKg: setup.weightKg,
      goal: setup.goal,
      focusAreas: setup.focusAreas,
      targets,
    })
    .where(eq(testers.id, testerId))
    .returning();
  return row;
}

export async function logEvent(testerId: string | null, name: string, props?: Record<string, unknown>) {
  await db.insert(events).values({ testerId, name, props });
}

export async function setTesterStatus(testerId: string, status: "active" | "paused") {
  const [row] = await db
    .update(testers)
    .set({ status })
    .where(eq(testers.id, testerId))
    .returning();
  return row;
}

// Permanently removes a tester and every row referencing them, atomically.
// Each table a tester's data can live in (as of the current schema) is
// listed here; a later build step that adds a new per-tester table
// (dinner_checks, deposits, survey_responses) must add a matching delete to
// this batch. refills references meals, so it must be deleted first.
export async function deleteTesterCompletely(testerId: string) {
  await db.batch([
    db.delete(events).where(eq(events.testerId, testerId)),
    db.delete(spotChecks).where(eq(spotChecks.testerId, testerId)),
    db.delete(refills).where(eq(refills.testerId, testerId)),
    db.delete(activities).where(eq(activities.testerId, testerId)),
    db.delete(meals).where(eq(meals.testerId, testerId)),
    db.delete(dayStatus).where(eq(dayStatus.testerId, testerId)),
    db.delete(consents).where(eq(consents.testerId, testerId)),
    db.delete(testers).where(eq(testers.id, testerId)),
  ]);
}

export async function listMealsForDate(testerId: string, date: string) {
  return db
    .select()
    .from(meals)
    .where(and(eq(meals.testerId, testerId), eq(meals.date, date)));
}

// Used by the nightly digest to compute "on track for 5 of 7 photo days"
// across the whole test so far, and by A6 later.
export async function listMealsForDateRange(testerId: string, fromDate: string, toDate: string) {
  return db
    .select()
    .from(meals)
    .where(and(eq(meals.testerId, testerId), gte(meals.date, fromDate), lte(meals.date, toDate)));
}

// A3 tester detail shows every meal a tester has ever logged, newest first.
export async function listAllMealsForTester(testerId: string) {
  return db
    .select()
    .from(meals)
    .where(eq(meals.testerId, testerId))
    .orderBy(desc(meals.openedAt));
}

export async function createMeal(params: {
  testerId: string;
  date: string;
  slot: string;
  entryType: "photo" | "described";
  estimate: MealEstimate;
  answer?: string | null;
  pickedOption?: string | null;
  isPractice: boolean;
  loggedBy?: string;
}) {
  const { estimate } = params;
  const [row] = await db
    .insert(meals)
    .values({
      testerId: params.testerId,
      date: params.date,
      slot: params.slot,
      entryType: params.entryType,
      initialEstimate: estimate,
      items: estimate.items,
      kcalLow: estimate.calories_range[0],
      kcalHigh: estimate.calories_range[1],
      kcalBest: estimate.calories_best,
      proteinLow: estimate.protein_g_range[0],
      proteinHigh: estimate.protein_g_range[1],
      carbsLow: estimate.carbs_g_range[0],
      carbsHigh: estimate.carbs_g_range[1],
      fibreLow: estimate.fibre_g_range[0],
      fibreHigh: estimate.fibre_g_range[1],
      confidence: estimate.confidence,
      confidenceReasons: estimate.confidence_reasons,
      question: estimate.question,
      answer: params.answer ?? null,
      pickedOption: params.pickedOption ?? null,
      isPractice: params.isPractice,
      loggedBy: params.loggedBy ?? "tester",
    })
    .returning();
  return row;
}

export async function correctMealItems(
  mealId: string,
  items: { name: string; portion: string; cooking?: string }[]
) {
  const [row] = await db
    .update(meals)
    .set({ items, corrected: true })
    .where(eq(meals.id, mealId))
    .returning();
  return row;
}

export async function getMealById(mealId: string) {
  const [row] = await db.select().from(meals).where(eq(meals.id, mealId));
  return row ?? null;
}

// Rebuilds a MealEstimate from a meal row's current (possibly already
// refilled) columns, so applyRefill always sees the latest state, not the
// original photo estimate (which stays frozen in initialEstimate).
export function mealRowToEstimate(row: typeof meals.$inferSelect): MealEstimate {
  return {
    items: row.items,
    calories_range: [row.kcalLow, row.kcalHigh],
    calories_best: row.kcalBest,
    protein_g_range: [row.proteinLow, row.proteinHigh],
    carbs_g_range: [row.carbsLow, row.carbsHigh],
    fibre_g_range: [row.fibreLow, row.fibreHigh],
    confidence: row.confidence,
    confidence_reasons: row.confidenceReasons ?? [],
    question: row.question,
    top_guesses: null,
  };
}

export async function listRefillsForMeal(mealId: string) {
  return db.select().from(refills).where(eq(refills.mealId, mealId)).orderBy(refills.createdAt);
}

// Applies a refill's updated estimate to the meal row and logs the refill
// with its before/after calorie figures. initialEstimate is never touched.
export async function addRefillToMeal(params: {
  mealId: string;
  testerId: string;
  text: string;
  before: MealEstimate;
  after: MealEstimate;
  isLate: boolean;
  loggedBy?: string;
}) {
  const { before, after } = params;
  const [refillRow, mealRow] = await db.batch([
    db
      .insert(refills)
      .values({
        testerId: params.testerId,
        mealId: params.mealId,
        text: params.text,
        kcalLowBefore: before.calories_range[0],
        kcalHighBefore: before.calories_range[1],
        kcalBestBefore: before.calories_best,
        kcalLowAfter: after.calories_range[0],
        kcalHighAfter: after.calories_range[1],
        kcalBestAfter: after.calories_best,
        isLate: params.isLate,
        loggedBy: params.loggedBy ?? "tester",
      })
      .returning(),
    db
      .update(meals)
      .set({
        items: after.items,
        kcalLow: after.calories_range[0],
        kcalHigh: after.calories_range[1],
        kcalBest: after.calories_best,
        proteinLow: after.protein_g_range[0],
        proteinHigh: after.protein_g_range[1],
        carbsLow: after.carbs_g_range[0],
        carbsHigh: after.carbs_g_range[1],
        fibreLow: after.fibre_g_range[0],
        fibreHigh: after.fibre_g_range[1],
        confidence: after.confidence,
        confidenceReasons: after.confidence_reasons,
      })
      .where(eq(meals.id, params.mealId))
      .returning(),
  ]);
  return { refill: refillRow[0], meal: mealRow[0] };
}

export async function closeMeal(mealId: string) {
  const [row] = await db
    .update(meals)
    .set({ closedAt: new Date() })
    .where(eq(meals.id, mealId))
    .returning();
  return row;
}

async function getOrCreateDayStatus(testerId: string, date: string) {
  const [existing] = await db
    .select()
    .from(dayStatus)
    .where(and(eq(dayStatus.testerId, testerId), eq(dayStatus.date, date)));
  if (existing) return existing;
  const [row] = await db
    .insert(dayStatus)
    .values({ testerId, date })
    .onConflictDoNothing()
    .returning();
  if (row) return row;
  // Lost a create race against another request for the same tester/date.
  const [after] = await db
    .select()
    .from(dayStatus)
    .where(and(eq(dayStatus.testerId, testerId), eq(dayStatus.date, date)));
  return after;
}

export async function adjustWater(testerId: string, date: string, deltaMl: number) {
  const day = await getOrCreateDayStatus(testerId, date);
  const nextMl = Math.max(0, day.waterMl + deltaMl);
  const [row] = await db
    .update(dayStatus)
    .set({ waterMl: nextMl, waterNotSent: false })
    .where(eq(dayStatus.id, day.id))
    .returning();
  return row;
}

export async function getDayStatus(testerId: string, date: string) {
  const [row] = await db
    .select()
    .from(dayStatus)
    .where(and(eq(dayStatus.testerId, testerId), eq(dayStatus.date, date)));
  return row ?? null;
}

export async function listActivitiesForDate(testerId: string, date: string) {
  return db
    .select()
    .from(activities)
    .where(and(eq(activities.testerId, testerId), eq(activities.date, date)))
    .orderBy(activities.createdAt);
}

export async function addActivity(params: {
  testerId: string;
  date: string;
  type: string;
  minutes: number;
  intensity: string;
  steps?: number | null;
  kcalBurned: number;
  isRough: boolean;
  loggedBy?: string;
}) {
  const [activityRow] = await db
    .insert(activities)
    .values({
      testerId: params.testerId,
      date: params.date,
      type: params.type,
      minutes: params.minutes,
      intensity: params.intensity,
      steps: params.steps ?? null,
      kcalBurned: params.kcalBurned,
      isRough: params.isRough,
      loggedBy: params.loggedBy ?? "tester",
    })
    .returning();
  await getOrCreateDayStatus(params.testerId, params.date);
  await db
    .update(dayStatus)
    .set({ activityNotSent: false })
    .where(and(eq(dayStatus.testerId, params.testerId), eq(dayStatus.date, params.date)));
  return activityRow;
}

export async function markDayFinished(testerId: string, date: string) {
  await getOrCreateDayStatus(testerId, date);
  await db
    .update(dayStatus)
    .set({ finishedEarly: true })
    .where(and(eq(dayStatus.testerId, testerId), eq(dayStatus.date, date)));
}

export async function markReportViewed(testerId: string, date: string) {
  const day = await getOrCreateDayStatus(testerId, date);
  if (day.reportViewedAt) return;
  await db
    .update(dayStatus)
    .set({ reportViewedAt: new Date() })
    .where(eq(dayStatus.id, day.id));
}

export async function createSpotCheck(params: {
  testerId: string;
  mealId: string;
  referenceKcal: number;
  source: string;
}) {
  const [row] = await db
    .insert(spotChecks)
    .values({
      testerId: params.testerId,
      mealId: params.mealId,
      referenceKcal: params.referenceKcal,
      source: params.source,
    })
    .returning();
  return row;
}

export async function listSpotChecksForTester(testerId: string) {
  return db.select().from(spotChecks).where(eq(spotChecks.testerId, testerId));
}

export async function getDigestLogForDate(date: string) {
  const [row] = await db.select().from(digestLog).where(eq(digestLog.date, date));
  return row ?? null;
}

export async function markDigestSent(date: string, status: string) {
  await db.insert(digestLog).values({ date, status }).onConflictDoNothing();
}

// Used by the "no activity for 2 days" tip and the digest's quiet-testers
// nudge list; filtering events.at by an IST calendar day needs a UTC range
// since the column is a plain timestamptz.
export async function listEventsByNameOnDate(
  name: string,
  range: { start: Date; end: Date }
) {
  return db
    .select()
    .from(events)
    .where(and(eq(events.name, name), gte(events.at, range.start), lt(events.at, range.end)));
}
