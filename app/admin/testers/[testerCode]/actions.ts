"use server";

import { revalidatePath } from "next/cache";
import {
  getTesterByCode,
  createMeal,
  addRefillToMeal,
  mealRowToEstimate,
  getMealById,
  adjustWater,
  addActivity,
  createSpotCheck,
  logEvent,
  deleteMeal,
  moveMealToSlot,
} from "@/lib/data";
import { isValidSlot } from "@/lib/slots";
import {
  estimateMeal,
  estimateMealFromDescription,
  applyRefill,
  applyRefillLegacy,
  EstimateError,
} from "@/lib/ai/estimate";
import type { LegacyMealEstimate } from "@/lib/ai/estimate";
import type { ResolvedItem } from "@/lib/nutrition";
import { computeCaloriesBurned } from "@/lib/met";

const REFILL_WINDOW_MINUTES = 60;

async function requireTester(testerCode: string) {
  const tester = await getTesterByCode(testerCode);
  if (!tester) throw new Error("Tester not found.");
  return tester;
}

// Admin-side equivalent of the tester's own log flow (app/log/actions.ts):
// the photo never touches disk or the database, it's resized to base64 in
// the browser, sent to this action, passed straight to the estimator, and
// discarded once the estimate comes back — same no-photo-storage rule.
export async function adminLogMealAction(params: {
  testerCode: string;
  date: string;
  slot: string;
  note?: string;
  imageBase64?: string;
  description?: string;
}) {
  const tester = await requireTester(params.testerCode);
  const context = { goal: tester.goal, focusAreas: tester.focusAreas as string[] | null };
  try {
    const { estimate, breakdown } = params.imageBase64
      ? await estimateMeal(params.imageBase64, params.note, context)
      : await estimateMealFromDescription(params.description!, params.note, context);
    await createMeal({
      testerId: tester.id,
      date: params.date,
      slot: params.slot,
      entryType: params.imageBase64 ? "photo" : "described",
      estimate,
      breakdown,
      estimateMethod: "table",
      isPractice: false,
      loggedBy: "admin",
    });
    await logEvent(tester.id, "meal_logged_by_admin", { slot: params.slot });
    revalidatePath(`/admin/testers/${params.testerCode}`);
    return { ok: true as const };
  } catch (err) {
    const message =
      err instanceof EstimateError ? err.friendlyMessage : "Couldn't read that. Please try again.";
    return { error: message };
  }
}

export async function adminAddRefillAction(params: {
  testerCode: string;
  mealId: string;
  text: string;
}) {
  const tester = await requireTester(params.testerCode);
  const meal = await getMealById(params.mealId);
  if (!meal || meal.testerId !== tester.id) return { error: "Meal not found." };

  const before = mealRowToEstimate(meal);
  const minutesElapsed = (Date.now() - meal.openedAt.getTime()) / 60_000;
  const isLate = Boolean(meal.closedAt) || minutesElapsed > REFILL_WINDOW_MINUTES;

  if (meal.estimateMethod === "table" && meal.breakdown) {
    const { estimate: after, breakdown: afterBreakdown } = await applyRefill(
      meal.breakdown as ResolvedItem[],
      before.confidence,
      params.text
    );
    await addRefillToMeal({
      mealId: params.mealId,
      testerId: tester.id,
      text: params.text,
      before,
      after,
      afterBreakdown,
      isLate,
      loggedBy: "admin",
    });
    revalidatePath(`/admin/testers/${params.testerCode}`);
    return { ok: true as const };
  }

  const legacyBefore: LegacyMealEstimate = { ...before, question: null, top_guesses: null };
  const after = await applyRefillLegacy(legacyBefore, params.text);
  await addRefillToMeal({
    mealId: params.mealId,
    testerId: tester.id,
    text: params.text,
    before,
    after,
    isLate,
    loggedBy: "admin",
  });
  revalidatePath(`/admin/testers/${params.testerCode}`);
  return { ok: true as const };
}

export async function adminAdjustWaterAction(params: {
  testerCode: string;
  date: string;
  deltaMl: number;
}) {
  const tester = await requireTester(params.testerCode);
  await adjustWater(tester.id, params.date, params.deltaMl);
  revalidatePath(`/admin/testers/${params.testerCode}`);
  return { ok: true as const };
}

export async function adminAddActivityAction(params: {
  testerCode: string;
  date: string;
  type: string;
  minutes: number;
  intensity: string;
  steps?: number | null;
}) {
  const tester = await requireTester(params.testerCode);
  const { kcalBurned, isRough } = computeCaloriesBurned({
    type: params.type,
    minutes: params.minutes,
    intensity: params.intensity,
    sex: tester.sex,
    weightKg: tester.weightKg,
  });
  await addActivity({
    testerId: tester.id,
    date: params.date,
    type: params.type,
    minutes: params.minutes,
    intensity: params.intensity,
    steps: params.steps ?? null,
    kcalBurned,
    isRough,
    loggedBy: "admin",
  });
  revalidatePath(`/admin/testers/${params.testerCode}`);
  return { ok: true as const };
}

export async function adminDeleteMealAction(params: { testerCode: string; mealId: string }) {
  const tester = await requireTester(params.testerCode);
  const meal = await getMealById(params.mealId);
  if (!meal || meal.testerId !== tester.id) return { error: "Meal not found." };

  await deleteMeal(params.mealId);
  await logEvent(tester.id, "meal_deleted", { date: meal.date, slot: meal.slot, deletedBy: "admin" });
  revalidatePath(`/admin/testers/${params.testerCode}`);
  return { ok: true as const };
}

export async function adminMoveMealAction(params: { testerCode: string; mealId: string; slot: string }) {
  const tester = await requireTester(params.testerCode);
  if (!isValidSlot(params.slot)) return { error: "Invalid slot." };
  const meal = await getMealById(params.mealId);
  if (!meal || meal.testerId !== tester.id) return { error: "Meal not found." };

  await moveMealToSlot(params.mealId, params.slot);
  await logEvent(tester.id, "meal_moved", { mealId: params.mealId, slot: params.slot });
  revalidatePath(`/admin/testers/${params.testerCode}`);
  return { ok: true as const };
}

export async function adminSaveSpotCheckAction(params: {
  testerCode: string;
  mealId: string;
  referenceKcal: number;
  source: string;
}) {
  const tester = await requireTester(params.testerCode);
  await createSpotCheck({
    testerId: tester.id,
    mealId: params.mealId,
    referenceKcal: params.referenceKcal,
    source: params.source,
  });
  revalidatePath(`/admin/testers/${params.testerCode}`);
  return { ok: true as const };
}
