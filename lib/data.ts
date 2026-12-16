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
  dinnerChecks,
  deposits,
  surveyResponses,
  signups,
  skippedMeals,
  sampleEstimateCache,
} from "@/lib/db/schema";
import { eq, and, gte, lte, lt, like, desc } from "drizzle-orm";
import { nanoid } from "nanoid";
import { computeTargets } from "@/lib/targets";
import { defaultStartDate, todayIST, addDaysIST, toIstDateString } from "@/lib/date";
import type { MealEstimate } from "@/lib/ai/estimate";
import type { ResolvedItem } from "@/lib/nutrition";

export async function listTesters() {
  return db.select().from(testers).orderBy(testers.createdAt);
}

// Part 10's admin "Demo accounts" overview: last active falls back to
// created_at when a tester has logged no events yet.
export async function listTestersWithLastActive() {
  const [allTesters, allEvents] = await Promise.all([
    db.select().from(testers).orderBy(testers.createdAt),
    db.select({ testerId: events.testerId, at: events.at }).from(events),
  ]);
  const lastActiveByTester = new Map<string, Date>();
  for (const e of allEvents) {
    if (!e.testerId) continue;
    const existing = lastActiveByTester.get(e.testerId);
    if (!existing || e.at > existing) lastActiveByTester.set(e.testerId, e.at);
  }
  return allTesters.map((t) => ({
    ...t,
    lastActiveAt: lastActiveByTester.get(t.id) ?? t.createdAt,
  }));
}

// Demo testers and Abhijit's own internal test codes (T01-T09) are excluded
// from A6 results by default (B5 item 4) — everyone else counts by default.
function defaultIncludeInResults(code: string): boolean {
  return code !== "DEMO1" && code !== "DEMO2" && !code.startsWith("T0");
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
    .values({
      code,
      firstName,
      token,
      ageBand,
      startDate: startDate ?? defaultStartDate(todayIST()),
      includeInResults: defaultIncludeInResults(code),
    })
    .returning();
  return row;
}

export async function setTesterIncludeInResults(testerId: string, includeInResults: boolean) {
  const [row] = await db
    .update(testers)
    .set({ includeInResults })
    .where(eq(testers.id, testerId))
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

export async function completeSetup(
  testerId: string,
  setup: {
    firstName: string;
    ageBand: string;
    sex: string;
    weightKg?: string;
    goal: string;
    focusAreas: string[];
    usualSlots?: string[];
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
      ...(setup.usualSlots ? { usualSlots: setup.usualSlots } : {}),
    })
    .where(eq(testers.id, testerId))
    .returning();
  return row;
}

export async function logEvent(testerId: string | null, name: string, props?: Record<string, unknown>) {
  await db.insert(events).values({ testerId, name, props });
}

// Used for one-time, per-tester tips (e.g. the add-to-home-screen tip) —
// "has this ever happened for this tester" rather than a dedicated column.
export async function hasLoggedEvent(testerId: string, name: string): Promise<boolean> {
  const [row] = await db
    .select({ id: events.id })
    .from(events)
    .where(and(eq(events.testerId, testerId), eq(events.name, name)));
  return Boolean(row);
}

// Admin-only retest aid: clears a one-time event (e.g. the home-screen tip)
// so it fires again on this tester's next page load.
export async function clearLoggedEvent(testerId: string, name: string) {
  await db.delete(events).where(and(eq(events.testerId, testerId), eq(events.name, name)));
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
// listed here; a later build step that adds a new per-tester table must add
// a matching delete to this batch. refills/dinner_checks reference meals,
// so they must be deleted before meals.
export async function deleteTesterCompletely(testerId: string) {
  await db.batch([
    db.delete(events).where(eq(events.testerId, testerId)),
    db.delete(spotChecks).where(eq(spotChecks.testerId, testerId)),
    db.delete(skippedMeals).where(eq(skippedMeals.testerId, testerId)),
    db.delete(dinnerChecks).where(eq(dinnerChecks.testerId, testerId)),
    db.delete(deposits).where(eq(deposits.testerId, testerId)),
    db.delete(surveyResponses).where(eq(surveyResponses.testerId, testerId)),
    db.delete(signups).where(eq(signups.testerId, testerId)),
    db.delete(refills).where(eq(refills.testerId, testerId)),
    db.delete(activities).where(eq(activities.testerId, testerId)),
    db.delete(meals).where(eq(meals.testerId, testerId)),
    db.delete(dayStatus).where(eq(dayStatus.testerId, testerId)),
    db.delete(consents).where(eq(consents.testerId, testerId)),
    db.delete(testers).where(eq(testers.id, testerId)),
  ]);
}

// "Reset demo" (About, Part 4.4): clears everything a demo account has
// logged, keeping the tester row itself so the same account and cookie
// keep working. refills/dinner_checks reference meals, so they go first.
export async function clearTesterLoggingData(testerId: string) {
  await db.batch([
    db.delete(skippedMeals).where(eq(skippedMeals.testerId, testerId)),
    db.delete(dinnerChecks).where(eq(dinnerChecks.testerId, testerId)),
    db.delete(refills).where(eq(refills.testerId, testerId)),
    db.delete(activities).where(eq(activities.testerId, testerId)),
    db.delete(meals).where(eq(meals.testerId, testerId)),
    db.delete(dayStatus).where(eq(dayStatus.testerId, testerId)),
  ]);
}

// Auto-deletion (Part 4.5): every demo account's code starts with "DEMO-",
// a convention rather than a schema column — the one tester kept from the
// alpha test (no such prefix) is exempt by construction, not by a flag.
export async function listExpiredDemoTesters(olderThanDays: number) {
  const cutoff = new Date(Date.now() - olderThanDays * 24 * 60 * 60 * 1000);
  return db
    .select()
    .from(testers)
    .where(and(like(testers.code, "DEMO-%"), lt(testers.createdAt, cutoff)));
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

// A6 results, computed across every tester at once.
export async function listAllMeals() {
  return db.select().from(meals);
}

export async function listAllRefills() {
  return db.select().from(refills);
}

export async function createMeal(params: {
  testerId: string;
  date: string;
  slot: string;
  entryType: "photo" | "described" | "sample";
  estimate: MealEstimate;
  breakdown?: ResolvedItem[] | null;
  estimateMethod?: "model" | "table";
  answer?: string | null;
  pickedOption?: string | null;
  isPractice: boolean;
  isLate?: boolean;
  hoursLate?: number | null;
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
      estimateMethod: params.estimateMethod ?? "model",
      breakdown: params.breakdown ?? null,
      answer: params.answer ?? null,
      pickedOption: params.pickedOption ?? null,
      isPractice: params.isPractice,
      isLate: params.isLate ?? false,
      hoursLate: params.hoursLate ?? null,
      loggedBy: params.loggedBy ?? "tester",
    })
    .returning();
  // Logging a meal supersedes any earlier skip for the same slot/day (for
  // example a slot auto-skipped by "Fasting today" that the tester then
  // decides to log after all).
  await unskipMeal(params.testerId, params.date, params.slot);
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

// Removes a meal and everything that only exists because of it (refills,
// spot checks — which require a meal, so can't just be unlinked). A dinner
// check is about the whole day, not just this meal, so it's unlinked
// (mealId set to null) rather than deleted. Returns the meal as it was
// right before deletion, for the caller's confirmation text and events.
export async function deleteMeal(mealId: string) {
  const meal = await getMealById(mealId);
  if (!meal) return null;
  await db.batch([
    db.delete(refills).where(eq(refills.mealId, mealId)),
    db.delete(spotChecks).where(eq(spotChecks.mealId, mealId)),
    db.update(dinnerChecks).set({ mealId: null }).where(eq(dinnerChecks.mealId, mealId)),
    db.delete(meals).where(eq(meals.id, mealId)),
  ]);
  return meal;
}

export async function moveMealToSlot(mealId: string, slot: string) {
  const [row] = await db.update(meals).set({ slot }).where(eq(meals.id, mealId)).returning();
  return row;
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
  afterBreakdown?: ResolvedItem[] | null;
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
        ...(params.afterBreakdown !== undefined ? { breakdown: params.afterBreakdown } : {}),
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

// Admin "Spot checks" page: every spot check across all testers, with the
// tester and meal it's checking so the accuracy summary can be computed
// without a second query per row.
export async function listAllSpotChecks() {
  return db
    .select({ spotCheck: spotChecks, meal: meals, tester: testers })
    .from(spotChecks)
    .innerJoin(meals, eq(spotChecks.mealId, meals.id))
    .innerJoin(testers, eq(spotChecks.testerId, testers.id));
}

export async function getDigestLogForDate(date: string) {
  const [row] = await db.select().from(digestLog).where(eq(digestLog.date, date));
  return row ?? null;
}

export async function markDigestSent(date: string, status: string) {
  await db.insert(digestLog).values({ date, status }).onConflictDoNothing();
}

// Part 6.3: 24h cache of each sample meal's real estimate.
export async function getCachedSampleEstimate(sampleId: string) {
  const [row] = await db
    .select()
    .from(sampleEstimateCache)
    .where(eq(sampleEstimateCache.sampleId, sampleId));
  if (!row) return null;
  const ageMs = Date.now() - row.createdAt.getTime();
  if (ageMs > 24 * 60 * 60 * 1000) return null;
  return row as { estimate: MealEstimate; breakdown: ResolvedItem[] };
}

export async function cacheSampleEstimate(sampleId: string, estimate: MealEstimate, breakdown: ResolvedItem[]) {
  await db
    .insert(sampleEstimateCache)
    .values({ sampleId, estimate, breakdown, createdAt: new Date() })
    .onConflictDoUpdate({
      target: sampleEstimateCache.sampleId,
      set: { estimate, breakdown, createdAt: new Date() },
    });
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

// Part 9: counts today's real (non-cached-sample) estimate calls, for the
// per-tester, global and per-IP caps in app/api/estimate/route.ts. Volume
// is small enough for a demo that filtering tester/IP in JS, rather than a
// jsonb query, is simplest.
export async function countEstimateCallsToday(range: { start: Date; end: Date }, testerId: string, ip: string) {
  const rows = await listEventsByNameOnDate("estimate_called", range);
  let global = 0;
  let tester = 0;
  let perIp = 0;
  for (const row of rows) {
    global++;
    if (row.testerId === testerId) tester++;
    if ((row.props as { ip?: string } | null)?.ip === ip) perIp++;
  }
  return { global, tester, perIp };
}

// --- T8 dinner check / A4 (B5) ---

export async function getDinnerCheckForDate(testerId: string, date: string) {
  const [row] = await db
    .select()
    .from(dinnerChecks)
    .where(and(eq(dinnerChecks.testerId, testerId), eq(dinnerChecks.date, date)));
  return row ?? null;
}

export async function createDinnerCheck(params: {
  testerId: string;
  date: string;
  mealId: string | null;
  counts: { roti: number; katoriDal: number; katoriSabzi: number; katoriRice: number; spoonGheeOrOil: number };
  text: string;
  referenceKcal: number;
}) {
  const [row] = await db
    .insert(dinnerChecks)
    .values({
      testerId: params.testerId,
      date: params.date,
      mealId: params.mealId,
      counts: params.counts,
      text: params.text,
    })
    .returning();
  if (params.mealId) {
    await createSpotCheck({
      testerId: params.testerId,
      mealId: params.mealId,
      referenceKcal: params.referenceKcal,
      source: "tester count",
    });
  }
  return row;
}

export async function listAllDinnerChecks() {
  return db
    .select({
      check: dinnerChecks,
      tester: testers,
      meal: meals,
    })
    .from(dinnerChecks)
    .innerJoin(testers, eq(dinnerChecks.testerId, testers.id))
    .leftJoin(meals, eq(dinnerChecks.mealId, meals.id))
    .orderBy(desc(dinnerChecks.createdAt));
}

export async function confirmDinnerCheckInsideRange(id: string, insideRange: boolean) {
  const [row] = await db
    .update(dinnerChecks)
    .set({ insideRange })
    .where(eq(dinnerChecks.id, id))
    .returning();
  return row;
}

// --- T8 founding offer / A5 deposits (B5) ---

export async function getDepositForTester(testerId: string) {
  const [row] = await db.select().from(deposits).where(eq(deposits.testerId, testerId));
  return row ?? null;
}

// Idempotent: called every time the founding-offer card renders, so
// "offered" counts are accurate even if the tester never taps a button.
export async function recordDepositOffered(testerId: string) {
  const existing = await getDepositForTester(testerId);
  if (existing) return existing;
  const [row] = await db.insert(deposits).values({ testerId }).onConflictDoNothing().returning();
  return row ?? (await getDepositForTester(testerId))!;
}

export async function recordDepositClaim(testerId: string) {
  await recordDepositOffered(testerId);
  const [row] = await db
    .update(deposits)
    .set({ status: "claimed", claimedAt: new Date() })
    .where(eq(deposits.testerId, testerId))
    .returning();
  return row;
}

export async function recordDepositDecline(testerId: string) {
  await recordDepositOffered(testerId);
  const [row] = await db
    .update(deposits)
    .set({ status: "declined", declinedAt: new Date() })
    .where(eq(deposits.testerId, testerId))
    .returning();
  return row;
}

export async function confirmDepositReceived(testerId: string, reference?: string) {
  const [row] = await db
    .update(deposits)
    .set({ status: "confirmed", confirmedAt: new Date(), reference: reference || null })
    .where(eq(deposits.testerId, testerId))
    .returning();
  return row;
}

export async function requestDepositRefund(testerId: string) {
  const [row] = await db
    .update(deposits)
    .set({ status: "refund_requested", refundRequestedAt: new Date() })
    .where(eq(deposits.testerId, testerId))
    .returning();
  return row;
}

export async function markDepositRefunded(testerId: string) {
  const [row] = await db
    .update(deposits)
    .set({ status: "refunded", refundedAt: new Date() })
    .where(eq(deposits.testerId, testerId))
    .returning();
  return row;
}

export async function listAllDeposits() {
  return db
    .select({ deposit: deposits, tester: testers })
    .from(deposits)
    .innerJoin(testers, eq(deposits.testerId, testers.id))
    .orderBy(desc(deposits.offeredAt));
}

// --- T8 survey (B5) ---

export async function getSurveyResponse(testerId: string) {
  const [row] = await db.select().from(surveyResponses).where(eq(surveyResponses.testerId, testerId));
  return row ?? null;
}

export async function createSurveyResponse(
  testerId: string,
  answers: {
    reportUsefulness: number;
    hardestSlot: string;
    hardestSlotWhy: string;
    wouldPay: "Yes" | "Maybe" | "No";
    wouldPayWhy: string;
    usedRefills: "Yes easy" | "Yes but fiddly" | "No";
    changeFirst: string;
  }
) {
  const existing = await getSurveyResponse(testerId);
  if (existing) return existing;
  const [row] = await db
    .insert(surveyResponses)
    .values({ testerId, answers })
    .onConflictDoNothing()
    .returning();
  return row ?? (await getSurveyResponse(testerId));
}

export async function listAllSurveyResponses() {
  return db
    .select({ response: surveyResponses, tester: testers })
    .from(surveyResponses)
    .innerJoin(testers, eq(surveyResponses.testerId, testers.id));
}

// --- A9 sign-ups (B5) ---

export async function createSignup(
  testerId: string,
  fields: {
    firstName: string;
    whatsappNumber?: string;
    city?: string;
    phoneType?: string;
    homeFood?: string;
    availability?: string;
    howHeard?: string;
    referredBy?: string;
    src?: string;
    contactConsent: boolean;
  }
) {
  await db.insert(signups).values({ testerId, ...fields }).onConflictDoNothing();
}

export async function listAllSignups() {
  return db
    .select({ signup: signups, tester: testers })
    .from(signups)
    .innerJoin(testers, eq(signups.testerId, testers.id))
    .orderBy(desc(signups.createdAt));
}

export async function getSignupForTester(testerId: string) {
  const [row] = await db.select().from(signups).where(eq(signups.testerId, testerId));
  return row;
}

// T0 backfill (A9 bug fix): lets a tester who signed up before the
// WhatsApp number / age band fields existed fill them in from a card on
// Today. Only touches the two fields the card asks for. Age band always
// lives on testers (the single source of truth), never on signups.
export async function updateSignupContactInfo(
  testerId: string,
  fields: { whatsappNumber?: string; ageBand?: string }
) {
  if (fields.whatsappNumber) {
    await db.update(signups).set({ whatsappNumber: fields.whatsappNumber }).where(eq(signups.testerId, testerId));
  }
  if (fields.ageBand) {
    await db.update(testers).set({ ageBand: fields.ageBand }).where(eq(testers.id, testerId));
  }
}

export type AdminSignupEditFields = {
  firstName: string;
  whatsappNumber: string;
  city: string;
  ageBand: string | null;
  phoneType: string | null;
  homeFood: string | null;
  availability: string | null;
  howHeard: string;
  referredBy: string;
  startDate: string;
};

// A9 / A3 "Edit details" form: admin can fill in or correct any sign-up or
// tester field, nothing required. Unlike updateSignupContactInfo (the
// tester-facing backfill card), this always writes exactly what's in the
// form — an admin clearing a field is a deliberate edit, not a no-op.
// Creates the signup row if one doesn't exist yet (a tester created
// directly in A1 never went through /join).
export async function adminEditTesterAndSignup(testerId: string, fields: AdminSignupEditFields) {
  const tester = await getTesterById(testerId);
  if (!tester) return null;

  await db
    .update(testers)
    .set({ firstName: fields.firstName, ageBand: fields.ageBand, startDate: fields.startDate })
    .where(eq(testers.id, testerId));

  const signupFields = {
    firstName: fields.firstName,
    whatsappNumber: fields.whatsappNumber || null,
    city: fields.city || null,
    phoneType: fields.phoneType,
    homeFood: fields.homeFood,
    availability: fields.availability,
    howHeard: fields.howHeard || null,
    referredBy: fields.referredBy || null,
    adminEditedAt: new Date(),
  };

  const existing = await getSignupForTester(testerId);
  if (existing) {
    await db.update(signups).set(signupFields).where(eq(signups.testerId, testerId));
  } else {
    await db.insert(signups).values({ testerId, ...signupFields });
  }
  return true;
}

export async function countSignupsOnDate(range: { start: Date; end: Date }) {
  const rows = await db
    .select({ id: signups.id })
    .from(signups)
    .where(and(gte(signups.createdAt, range.start), lt(signups.createdAt, range.end)));
  return rows.length;
}

export async function updateSignupStatus(id: string, status: string) {
  const [row] = await db.update(signups).set({ status }).where(eq(signups.id, id)).returning();
  return row;
}

// --- T9 "Delete my data" request (B5) ---
//
// Reuses the existing events table (tester-scoped, already in the delete
// batch) instead of a new table: a request is just an event name, and
// "handled" is a second event rather than a status column.

export async function requestDataDeletion(testerId: string) {
  await logEvent(testerId, "delete_data_requested");
}

export async function acknowledgeDataDeletionRequest(testerId: string) {
  await logEvent(testerId, "delete_data_handled");
}

// --- Skip a meal / fasting day / usual meals ---

export async function getSkippedMeal(testerId: string, date: string, slot: string) {
  const [row] = await db
    .select()
    .from(skippedMeals)
    .where(and(eq(skippedMeals.testerId, testerId), eq(skippedMeals.date, date), eq(skippedMeals.slot, slot)));
  return row ?? null;
}

export async function listSkippedMealsForDate(testerId: string, date: string) {
  return db
    .select()
    .from(skippedMeals)
    .where(and(eq(skippedMeals.testerId, testerId), eq(skippedMeals.date, date)));
}

// Used by the week calendar (Today and the report page) to get a whole
// week's skips in one query instead of one per tile.
export async function listSkippedMealsForDateRange(testerId: string, fromDate: string, toDate: string) {
  return db
    .select()
    .from(skippedMeals)
    .where(
      and(eq(skippedMeals.testerId, testerId), gte(skippedMeals.date, fromDate), lte(skippedMeals.date, toDate))
    );
}

export async function listAllSkippedMeals() {
  return db.select().from(skippedMeals);
}

export async function skipMeal(testerId: string, date: string, slot: string, reason: string) {
  const [row] = await db
    .insert(skippedMeals)
    .values({ testerId, date, slot, reason })
    .onConflictDoUpdate({
      target: [skippedMeals.testerId, skippedMeals.date, skippedMeals.slot],
      set: { reason },
    })
    .returning();
  return row;
}

export async function unskipMeal(testerId: string, date: string, slot: string) {
  await db
    .delete(skippedMeals)
    .where(and(eq(skippedMeals.testerId, testerId), eq(skippedMeals.date, date), eq(skippedMeals.slot, slot)));
}

export async function setDayFasting(testerId: string, date: string) {
  const day = await getOrCreateDayStatus(testerId, date);
  await db.update(dayStatus).set({ isFasting: true }).where(eq(dayStatus.id, day.id));
}

// "Fasting today" (one tap, Today): marks the day and skips every slot not
// already logged or already skipped. Anything already logged still counts.
export async function markFastingDay(testerId: string, date: string, allSlots: string[]) {
  await setDayFasting(testerId, date);
  const [todaysMeals, todaysSkips] = await Promise.all([
    listMealsForDate(testerId, date),
    listSkippedMealsForDate(testerId, date),
  ]);
  const loggedSlots = new Set(todaysMeals.map((m) => m.slot));
  const skippedSlots = new Set(todaysSkips.map((s) => s.slot));
  for (const slot of allSlots) {
    if (!loggedSlots.has(slot) && !skippedSlots.has(slot)) {
      await skipMeal(testerId, date, slot, "Fasting");
    }
  }
}

export async function updateTesterUsualSlots(testerId: string, usualSlots: string[]) {
  const [row] = await db
    .update(testers)
    .set({ usualSlots })
    .where(eq(testers.id, testerId))
    .returning();
  return row;
}

export async function listDayStatusRangeForTester(testerId: string, fromDate: string, toDate: string) {
  return db
    .select()
    .from(dayStatus)
    .where(and(eq(dayStatus.testerId, testerId), gte(dayStatus.date, fromDate), lte(dayStatus.date, toDate)));
}

export async function listPendingDataDeletionRequests() {
  const requested = await db
    .select({ testerId: events.testerId, at: events.at })
    .from(events)
    .where(eq(events.name, "delete_data_requested"))
    .orderBy(desc(events.at));
  const handled = await db
    .select({ testerId: events.testerId })
    .from(events)
    .where(eq(events.name, "delete_data_handled"));
  const handledSet = new Set(handled.map((h) => h.testerId));
  const seen = new Set<string>();
  const pending: { testerId: string; at: Date }[] = [];
  for (const r of requested) {
    if (!r.testerId || handledSet.has(r.testerId) || seen.has(r.testerId)) continue;
    seen.add(r.testerId);
    pending.push({ testerId: r.testerId, at: r.at });
  }
  return pending;
}

// Admin nav badges: counts only things needing action, never a backlog
// total — a zero is simply no badge (see components/nav/AdminNav.tsx).
export async function getAdminBadgeCounts() {
  const [allSignups, allDinnerChecks, allDeposits, pendingDeletions] = await Promise.all([
    listAllSignups(),
    listAllDinnerChecks(),
    listAllDeposits(),
    listPendingDataDeletionRequests(),
  ]);
  return {
    newSignups: allSignups.filter(({ signup }) => signup.status === "new").length,
    dinnerChecksWaiting: allDinnerChecks.filter(({ check }) => check.insideRange === null).length,
    depositsWaiting: allDeposits.filter(({ deposit }) => deposit.status === "claimed").length,
    requestsOpen: pendingDeletions.length,
  };
}

// Part 1.2 of the portfolio-demo pivot: stops the alpha test without
// deleting any data yet. Idempotent — only touches testers not already
// paused, so it's safe to click more than once.
export async function pauseAllTesters() {
  const all = await db.select({ id: testers.id, status: testers.status }).from(testers);
  const toPause = all.filter((t) => t.status !== "paused");
  if (toPause.length === 0) return 0;
  await Promise.all(toPause.map((t) => db.update(testers).set({ status: "paused" }).where(eq(testers.id, t.id))));
  return toPause.length;
}

export async function listAllDayStatus() {
  return db.select().from(dayStatus);
}

// A per-tester row for the admin to eyeball and confirm before the case
// study's own filtering is decided — which testers are real alpha
// participants vs. founder/test/demo activity. No names or phone numbers:
// just code, dates, source tag, and a meal count.
export async function buildTesterSummaryForCaseStudy(): Promise<
  { code: string; createdAt: string; startDate: string | null; src: string | null; mealCount: number }[]
> {
  const [allTesters, allMeals, allSignups] = await Promise.all([
    listTesters(),
    listAllMeals(),
    listAllSignups(),
  ]);
  const srcByTesterId = new Map(allSignups.map(({ signup }) => [signup.testerId, signup.src]));
  const mealCountByTesterId = new Map<string, number>();
  for (const m of allMeals) mealCountByTesterId.set(m.testerId, (mealCountByTesterId.get(m.testerId) ?? 0) + 1);

  return allTesters.map((t) => ({
    code: t.code,
    createdAt: t.createdAt.toISOString().slice(0, 10),
    startDate: t.startDate,
    src: srcByTesterId.get(t.id) ?? null,
    mealCount: mealCountByTesterId.get(t.id) ?? 0,
  }));
}

// Part 1.3: real, aggregate-only numbers for docs/CASE_STUDY_DATA.md — no
// names, phone numbers or per-person rows. Rendered by /admin/case-study
// since this sandbox can't reach the production database directly; the
// admin pastes this back for the build to save into the actual file.
// Confirmed with Abhijit on 2026-12-16 after reviewing the per-tester
// table at /admin/case-study ("Looks like" was only a prefix-based guess):
// these are the only real alpha-test participants. Every DEMO- account is
// from testing the portfolio-demo pivot itself (this build, same day),
// not the alpha test, and is excluded entirely below.
const CONFIRMED_ALPHA_TESTER_CODES = ["J01", "J02", "J03"];

export async function buildCaseStudyMarkdown(): Promise<string> {
  const [allTesters, allMeals, allRefills, allSkipped, allDayStatus, allSignups] = await Promise.all([
    listTesters(),
    listAllMeals(),
    listAllRefills(),
    listAllSkippedMeals(),
    listAllDayStatus(),
    listAllSignups(),
  ]);

  const confirmedTesters = allTesters.filter((t) => CONFIRMED_ALPHA_TESTER_CODES.includes(t.code));
  const confirmedIds = new Set(confirmedTesters.map((t) => t.id));
  const windowByTesterId = new Map(
    confirmedTesters
      .filter((t) => t.startDate)
      .map((t) => [t.id, { start: t.startDate as string, end: addDaysIST(t.startDate as string, 6) }])
  );
  const inWindow = (testerId: string, dateStr: string) => {
    const w = windowByTesterId.get(testerId);
    return !!w && dateStr >= w.start && dateStr <= w.end;
  };

  const excludedTesters = allTesters.filter((t) => !confirmedIds.has(t.id));
  const excludedMeals = allMeals.filter((m) => !confirmedIds.has(m.testerId));

  const confirmedMealsAll = allMeals.filter((m) => confirmedIds.has(m.testerId));
  const meals = confirmedMealsAll.filter((m) => inWindow(m.testerId, m.date));
  const founderMeals = confirmedMealsAll.filter((m) => !inWindow(m.testerId, m.date));

  const refillDate = (r: (typeof allRefills)[number]) => toIstDateString(r.createdAt);
  const confirmedRefillsAll = allRefills.filter((r) => confirmedIds.has(r.testerId));
  const refills = confirmedRefillsAll.filter((r) => inWindow(r.testerId, refillDate(r)));
  const founderRefills = confirmedRefillsAll.filter((r) => !inWindow(r.testerId, refillDate(r)));

  const confirmedSkippedAll = allSkipped.filter((s) => confirmedIds.has(s.testerId));
  const skipped = confirmedSkippedAll.filter((s) => inWindow(s.testerId, s.date));
  const founderSkipped = confirmedSkippedAll.filter((s) => !inWindow(s.testerId, s.date));

  const confirmedDayStatusAll = allDayStatus.filter((d) => confirmedIds.has(d.testerId));
  const dayStatusRows = confirmedDayStatusAll.filter((d) => inWindow(d.testerId, d.date));
  const founderDayStatus = confirmedDayStatusAll.filter((d) => !inWindow(d.testerId, d.date));

  const lines: string[] = [];
  lines.push("# ThaliLens Alpha — case study data");
  lines.push("");
  lines.push(
    `Generated ${todayIST()}. Covers only the ${CONFIRMED_ALPHA_TESTER_CODES.length} confirmed real alpha testers, and only activity inside each one's own 7-day test window (their start date through start date + 6 days). Aggregate numbers only — no names, phone numbers or per-person rows.`
  );
  lines.push("");

  lines.push("## Sign-ups by source");
  const signupDates = allSignups.map(({ signup }) => toIstDateString(signup.createdAt)).sort();
  if (signupDates.length > 0) {
    lines.push(`_Covers sign-ups from ${signupDates[0]} to ${signupDates[signupDates.length - 1]} — real visitors, not filtered to the confirmed testers above._`);
  }
  const bySrc = new Map<string, number>();
  for (const { signup } of allSignups) {
    const key = signup.src || "(none)";
    bySrc.set(key, (bySrc.get(key) ?? 0) + 1);
  }
  if (bySrc.size === 0) lines.push("- not tracked (no sign-ups)");
  else for (const [src, count] of bySrc) lines.push(`- ${src}: ${count}`);
  lines.push("");

  lines.push("## Active testers by day");
  const byDate = new Map<string, Set<string>>();
  for (const m of meals) {
    if (!byDate.has(m.date)) byDate.set(m.date, new Set());
    byDate.get(m.date)!.add(m.testerId);
  }
  const sortedDates = [...byDate.keys()].sort();
  if (sortedDates.length === 0) lines.push("- not tracked (no meals logged)");
  else for (const d of sortedDates) lines.push(`- ${d}: ${byDate.get(d)!.size} testers`);
  lines.push("");

  lines.push("## Meals logged");
  lines.push(`- Total: ${meals.length}`);
  const byEntryType = new Map<string, number>();
  for (const m of meals) byEntryType.set(m.entryType, (byEntryType.get(m.entryType) ?? 0) + 1);
  for (const [type, count] of byEntryType) lines.push(`- ${type}: ${count}`);
  lines.push("");

  const avgConfidence = meals.length > 0 ? meals.reduce((s, m) => s + m.confidence, 0) / meals.length : null;
  lines.push("## Confidence");
  lines.push(avgConfidence !== null ? `- Average confidence: ${(avgConfidence * 100).toFixed(1)}%` : "- not tracked (no meals logged)");
  const withQuestion = meals.filter((m) => m.question !== null).length;
  lines.push(
    meals.length > 0
      ? `- Share of estimates that asked a question: ${((withQuestion / meals.length) * 100).toFixed(1)}% (${withQuestion} of ${meals.length})`
      : "- not tracked (no meals logged)"
  );
  lines.push("");

  lines.push("## Refills, skips, fasting, corrections");
  lines.push(`- Refills added: ${refills.length}`);
  lines.push(`- Meals skipped: ${skipped.length}`);
  const fastingDays = dayStatusRows.filter((d) => d.isFasting).length;
  lines.push(`- Fasting days: ${fastingDays}`);
  const corrections = meals.filter((m) => m.corrected).length;
  lines.push(`- Corrections: ${corrections}`);
  lines.push("");

  lines.push("## Reports");
  const reportsViewed = dayStatusRows.filter((d) => d.reportViewedAt !== null).length;
  lines.push(`- Reports viewed: ${reportsViewed} of ${dayStatusRows.length} day-records`);
  lines.push("");

  lines.push("## AI cost per estimate");
  lines.push("- not tracked (token usage isn't logged in lib/ai/estimate.ts)");
  lines.push("");

  lines.push("## Founder testing during build");
  lines.push(
    "Activity by the confirmed testers above, outside their own test window — pre/post-test verification, not genuine alpha participation. Counts only:"
  );
  lines.push(`- Meals: ${founderMeals.length}`);
  lines.push(`- Refills: ${founderRefills.length}`);
  lines.push(`- Skipped-meal records: ${founderSkipped.length}`);
  lines.push(`- Day-status records: ${founderDayStatus.length}`);
  lines.push("");

  lines.push("## Excluded test accounts");
  lines.push("Every tester account other than the confirmed alpha testers above (all from testing the portfolio-demo pivot, not the alpha test). Counts only:");
  lines.push(`- Accounts excluded: ${excludedTesters.length}`);
  lines.push(`- Meals excluded: ${excludedMeals.length}`);

  return lines.join("\n");
}
