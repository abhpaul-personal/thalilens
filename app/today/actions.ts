"use server";

import { redirect } from "next/navigation";
import { getTesterToken } from "@/lib/auth";
import {
  getTesterByToken,
  adjustWater,
  addActivity,
  markDayFinished,
  logEvent,
  listMealsForDate,
  createDinnerCheck,
  recordDepositClaim,
  recordDepositDecline,
  createSurveyResponse,
  requestDataDeletion,
  updateSignupContactInfo,
  updateTesterUsualSlots,
  skipMeal,
  unskipMeal,
  markFastingDay,
} from "@/lib/data";
import { todayIST, isLoggingDateEditable } from "@/lib/date";
import { computeCaloriesBurned } from "@/lib/met";
import { computeDinnerReferenceKcal, type DinnerCounts } from "@/lib/dinner";
import { isValidSlot, usualSlotsOrDefault, ALL_SLOT_SLUGS, SKIP_REASONS } from "@/lib/slots";

const WATER_GLASS_ML = 250;

async function requireActiveTester() {
  const token = await getTesterToken();
  if (!token) redirect("/link-needed");
  const tester = await getTesterByToken(token);
  if (!tester) redirect("/link-needed");
  if (tester.status === "paused") redirect("/paused");
  return tester;
}

export async function adjustWaterAction(glassDelta: number) {
  const tester = await requireActiveTester();
  const date = todayIST();
  const day = await adjustWater(tester.id, date, glassDelta * WATER_GLASS_ML);
  await logEvent(tester.id, "water_adjusted", { glassDelta, date });
  return { waterMl: day.waterMl };
}

export async function addActivityAction(params: {
  type: string;
  minutes: number;
  intensity: string;
  steps?: number | null;
}) {
  const tester = await requireActiveTester();
  const date = todayIST();
  const { kcalBurned, isRough } = computeCaloriesBurned({
    type: params.type,
    minutes: params.minutes,
    intensity: params.intensity,
    sex: tester.sex,
    weightKg: tester.weightKg,
  });
  const activity = await addActivity({
    testerId: tester.id,
    date,
    type: params.type,
    minutes: params.minutes,
    intensity: params.intensity,
    steps: params.steps ?? null,
    kcalBurned,
    isRough,
  });
  await logEvent(tester.id, "activity_logged", { type: params.type, minutes: params.minutes });
  return { activity };
}

export async function finishDayAction() {
  const tester = await requireActiveTester();
  const date = todayIST();
  await markDayFinished(tester.id, date);
  await logEvent(tester.id, "day_finished", { date });
  return { ok: true as const };
}

// T8 dinner check. Links to today's dinner meal if one was already logged;
// otherwise the counts are still saved against this date with no meal to
// compare against (the check can fire at 21:00 even if dinner was never
// logged — see lib/db/schema.ts dinnerChecks.mealId).
export async function submitDinnerCheckAction(counts: DinnerCounts, text: string) {
  const tester = await requireActiveTester();
  const date = todayIST();
  const [dinnerMeal] = await listMealsForDate(tester.id, date).then((meals) =>
    meals.filter((m) => m.slot === "dinner")
  );
  const referenceKcal = computeDinnerReferenceKcal(counts);
  await createDinnerCheck({
    testerId: tester.id,
    date,
    mealId: dinnerMeal?.id ?? null,
    counts,
    text,
    referenceKcal,
  });
  await logEvent(tester.id, "dinner_check_submitted", { date });
  return { ok: true as const };
}

export async function claimFoundingOfferAction() {
  const tester = await requireActiveTester();
  await recordDepositClaim(tester.id);
  await logEvent(tester.id, "founding_offer_claimed");
  return { ok: true as const };
}

export async function declineFoundingOfferAction() {
  const tester = await requireActiveTester();
  await recordDepositDecline(tester.id);
  await logEvent(tester.id, "founding_offer_declined");
  return { ok: true as const };
}

export async function submitSurveyAction(answers: {
  reportUsefulness: number;
  hardestSlot: string;
  hardestSlotWhy: string;
  wouldPay: "Yes" | "Maybe" | "No";
  wouldPayWhy: string;
  usedRefills: "Yes easy" | "Yes but fiddly" | "No";
  changeFirst: string;
}) {
  const tester = await requireActiveTester();
  await createSurveyResponse(tester.id, answers);
  await logEvent(tester.id, "survey_submitted");
  return { ok: true as const };
}

export async function requestDataDeletionAction() {
  const tester = await requireActiveTester();
  await requestDataDeletion(tester.id);
  return { ok: true as const };
}

const WHATSAPP_PATTERN = /^[6-9]\d{9}$/;
const AGE_BANDS = ["18 to 30", "30 to 40", "40 to 50", "50 to 60", "60+"];

export async function saveMissingContactInfoAction(whatsappNumber: string, ageBand: string) {
  const tester = await requireActiveTester();
  const number = whatsappNumber.trim();
  const band = ageBand.trim();
  const fields: { whatsappNumber?: string; ageBand?: string } = {};
  if (number) {
    if (!WHATSAPP_PATTERN.test(number)) {
      return { error: "Enter a valid 10-digit Indian mobile number." };
    }
    fields.whatsappNumber = number;
  }
  if (band) {
    if (!AGE_BANDS.includes(band)) return { error: "Choose a valid age band." };
    fields.ageBand = band;
  }
  await updateSignupContactInfo(tester.id, fields);
  return { ok: true as const };
}

// --- Skip a meal / fasting day / usual meals ---

export async function updateUsualSlotsAction(slots: string[]) {
  const tester = await requireActiveTester();
  const valid = slots.filter((s) => isValidSlot(s));
  await updateTesterUsualSlots(tester.id, valid.length > 0 ? valid : ALL_SLOT_SLUGS);
  await logEvent(tester.id, "usual_slots_updated", { slots: valid });
  return { ok: true as const };
}

export async function skipMealAction(date: string, slot: string, reason: string) {
  const tester = await requireActiveTester();
  if (!isValidSlot(slot)) return { error: "Invalid slot." };
  if (!isLoggingDateEditable(date)) return { error: "That day is closed." };
  if (!(SKIP_REASONS as readonly string[]).includes(reason)) return { error: "Invalid reason." };
  await skipMeal(tester.id, date, slot, reason);
  await logEvent(tester.id, "meal_skipped", { date, slot, reason });
  return { ok: true as const };
}

export async function unskipMealAction(date: string, slot: string) {
  const tester = await requireActiveTester();
  if (!isLoggingDateEditable(date)) return { error: "That day is closed." };
  await unskipMeal(tester.id, date, slot);
  await logEvent(tester.id, "meal_skip_undone", { date, slot });
  return { ok: true as const };
}

// "Fasting today" only ever applies to the real current day, never a past
// date reached through the late-logging window.
export async function markFastingDayAction() {
  const tester = await requireActiveTester();
  const date = todayIST();
  const usualSlots = usualSlotsOrDefault(tester.usualSlots);
  await markFastingDay(tester.id, date, usualSlots);
  await logEvent(tester.id, "fasting_day_marked", { date });
  return { ok: true as const };
}
