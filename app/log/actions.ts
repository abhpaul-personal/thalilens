"use server";

import { redirect, notFound } from "next/navigation";
import { getTesterToken, isAdminSession } from "@/lib/auth";
import {
  getTesterByToken,
  createMeal,
  correctMealItems,
  getMealById,
  mealRowToEstimate,
  addRefillToMeal,
  closeMeal,
  logEvent,
  deleteMeal,
  moveMealToSlot,
} from "@/lib/data";
import { isValidSlot } from "@/lib/slots";
import { applyRefill, applyRefillLegacy } from "@/lib/ai/estimate";
import type { MealEstimate, LegacyMealEstimate } from "@/lib/ai/estimate";
import type { ResolvedItem } from "@/lib/nutrition";
import { todayIST, isLoggingDateEditable, hoursLateSinceReportTime } from "@/lib/date";

const REFILL_WINDOW_MINUTES = 60;

async function requireActiveTester() {
  const token = await getTesterToken();
  if (!token) redirect("/link-needed");
  const tester = await getTesterByToken(token);
  if (!tester) redirect("/link-needed");
  if (tester.status === "paused") redirect("/paused");
  return tester;
}

export async function logMealAction(params: {
  slot: string;
  date: string;
  entryType: "photo" | "described" | "sample";
  estimate: MealEstimate;
  breakdown?: ResolvedItem[] | null;
  answer?: string | null;
  pickedOption?: string | null;
  isPractice: boolean;
}) {
  const tester = await requireActiveTester();
  if (!isLoggingDateEditable(params.date)) {
    throw new Error("That day is closed for new entries.");
  }
  const isLate = params.date !== todayIST();
  const meal = await createMeal({
    testerId: tester.id,
    date: params.date,
    slot: params.slot,
    entryType: params.entryType,
    estimate: params.estimate,
    breakdown: params.breakdown ?? null,
    estimateMethod: params.breakdown ? "table" : "model",
    answer: params.answer ?? null,
    pickedOption: params.pickedOption ?? null,
    isPractice: params.isPractice,
    isLate,
    hoursLate: isLate ? hoursLateSinceReportTime(params.date) : null,
  });
  await logEvent(tester.id, "meal_logged", {
    slot: params.slot,
    entryType: params.entryType,
    confidence: params.estimate.confidence,
    isPractice: params.isPractice,
    isLate,
  });
  return { id: meal.id };
}

export async function correctMealAction(
  mealId: string,
  items: { name: string; portion: string; cooking?: string }[]
) {
  const tester = await requireActiveTester();
  await correctMealItems(mealId, items);
  await logEvent(tester.id, "meal_corrected", { mealId });
  return { ok: true as const };
}

async function requireOwnedMeal(mealId: string) {
  const tester = await requireActiveTester();
  const meal = await getMealById(mealId);
  if (!meal || meal.testerId !== tester.id) notFound();
  if (!isLoggingDateEditable(meal.date)) {
    throw new Error("That day is closed for changes.");
  }
  return { tester, meal };
}

// testMinutesElapsed lets us simulate the meal having been open longer than
// it really has, so the 60-minute window can be tested without waiting —
// only honored when the request's own browser also carries the admin
// session cookie, so a tester can never use it to fake an earlier time.
export async function addRefillAction(
  mealId: string,
  text: string,
  testMinutesElapsed?: number
) {
  const { tester, meal } = await requireOwnedMeal(mealId);

  const realMinutesElapsed = (Date.now() - meal.openedAt.getTime()) / 60_000;
  const minutesElapsed =
    typeof testMinutesElapsed === "number" && (await isAdminSession())
      ? testMinutesElapsed
      : realMinutesElapsed;
  const isLate = Boolean(meal.closedAt) || minutesElapsed > REFILL_WINDOW_MINUTES;

  const before = mealRowToEstimate(meal);

  // Meals logged with the table method carry a breakdown to recalculate
  // from deterministically; older meals (estimate_method = "model") have
  // none, so their refills keep using the legacy whole-meal re-estimate.
  if (meal.estimateMethod === "table" && meal.breakdown) {
    const { estimate: after, breakdown: afterBreakdown } = await applyRefill(
      meal.breakdown as ResolvedItem[],
      before.confidence,
      text
    );
    const { meal: updatedMeal } = await addRefillToMeal({
      mealId,
      testerId: tester.id,
      text,
      before,
      after,
      afterBreakdown,
      isLate,
    });
    await logEvent(tester.id, "refill_added", { mealId, isLate });
    return { meal: updatedMeal, estimate: after };
  }

  const legacyBefore: LegacyMealEstimate = { ...before, question: null, top_guesses: null };
  const after = await applyRefillLegacy(legacyBefore, text);
  const { meal: updatedMeal } = await addRefillToMeal({
    mealId,
    testerId: tester.id,
    text,
    before,
    after,
    isLate,
  });

  await logEvent(tester.id, "refill_added", { mealId, isLate });
  return { meal: updatedMeal, estimate: after };
}

export async function finishMealAction(mealId: string) {
  const { tester } = await requireOwnedMeal(mealId);
  await closeMeal(mealId);
  await logEvent(tester.id, "meal_finished", { mealId });
  return { ok: true as const };
}

export async function deleteMealAction(mealId: string) {
  const { tester, meal } = await requireOwnedMeal(mealId);
  await deleteMeal(mealId);
  // Deliberately no meal details (items, calories) in the event — just
  // enough to see how often testers delete and start wondering why.
  await logEvent(tester.id, "meal_deleted", { date: meal.date, slot: meal.slot, deletedBy: "tester" });
  return { ok: true as const };
}

export async function moveMealAction(mealId: string, slot: string) {
  const { tester } = await requireOwnedMeal(mealId);
  if (!isValidSlot(slot)) return { error: "Invalid slot." };
  await moveMealToSlot(mealId, slot);
  await logEvent(tester.id, "meal_moved", { mealId, slot });
  return { ok: true as const };
}
