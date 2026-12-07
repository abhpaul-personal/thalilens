"use server";

import { redirect } from "next/navigation";
import { getTesterToken } from "@/lib/auth";
import {
  getTesterByToken,
  createMeal,
  correctMealItems,
  logEvent,
} from "@/lib/data";
import type { MealEstimate } from "@/lib/ai/estimate";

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
  entryType: "photo" | "described";
  estimate: MealEstimate;
  answer?: string | null;
  pickedOption?: string | null;
  isPractice: boolean;
}) {
  const tester = await requireActiveTester();
  const meal = await createMeal({
    testerId: tester.id,
    date: params.date,
    slot: params.slot,
    entryType: params.entryType,
    estimate: params.estimate,
    answer: params.answer ?? null,
    pickedOption: params.pickedOption ?? null,
    isPractice: params.isPractice,
  });
  await logEvent(tester.id, "meal_logged", {
    slot: params.slot,
    entryType: params.entryType,
    confidence: params.estimate.confidence,
    isPractice: params.isPractice,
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
