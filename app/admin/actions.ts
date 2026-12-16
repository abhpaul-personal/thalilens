"use server";

import { revalidatePath } from "next/cache";
import { Resend } from "resend";
import {
  createTester,
  resetTesterToken,
  getTesterById,
  getTesterByCode,
  setTesterStatus,
  updateTesterStartDate,
  setTesterIncludeInResults,
  deleteTesterCompletely,
  createMeal,
  correctMealItems,
  addRefillToMeal,
  mealRowToEstimate,
  addActivity,
  adjustWater,
  confirmDinnerCheckInsideRange,
  confirmDepositReceived,
  requestDepositRefund,
  markDepositRefunded,
  updateSignupStatus,
  acknowledgeDataDeletionRequest,
  adminEditTesterAndSignup,
  pauseAllTesters,
  type AdminSignupEditFields,
} from "@/lib/data";
import { buildDigest } from "@/lib/digest";
import { addDaysIST, todayIST } from "@/lib/date";
import type { MealEstimate } from "@/lib/ai/estimate";

export async function createTesterAction(formData: FormData) {
  const code = String(formData.get("code") || "").trim();
  const firstName = String(formData.get("firstName") || "").trim();
  const ageBand = String(formData.get("ageBand") || "").trim() || undefined;
  const startDate = String(formData.get("startDate") || "").trim() || undefined;

  if (!code || !firstName) return;

  await createTester(code, firstName, ageBand, startDate);
  revalidatePath("/admin");
}

export async function setTesterStartDateAction(testerId: string, startDate: string) {
  if (!testerId || !/^\d{4}-\d{2}-\d{2}$/.test(startDate)) {
    return { error: "Invalid date." };
  }
  await updateTesterStartDate(testerId, startDate);
  revalidatePath("/admin");
  return { ok: true as const };
}

export async function setTesterIncludeInResultsAction(testerId: string, include: boolean) {
  if (!testerId) return;
  await setTesterIncludeInResults(testerId, include);
  revalidatePath("/admin");
  revalidatePath("/admin/results");
}

export async function confirmDinnerCheckAction(id: string, insideRange: boolean) {
  if (!id) return;
  await confirmDinnerCheckInsideRange(id, insideRange);
  revalidatePath("/admin/dinner-checks");
}

export async function confirmDepositReceivedAction(testerId: string, reference?: string) {
  if (!testerId) return;
  await confirmDepositReceived(testerId, reference);
  revalidatePath("/admin/deposits");
}

export async function requestDepositRefundAction(testerId: string) {
  if (!testerId) return;
  await requestDepositRefund(testerId);
  revalidatePath("/admin/deposits");
}

export async function markDepositRefundedAction(testerId: string) {
  if (!testerId) return;
  await markDepositRefunded(testerId);
  revalidatePath("/admin/deposits");
}

export async function updateSignupStatusAction(id: string, status: string) {
  if (!id) return;
  await updateSignupStatus(id, status);
  revalidatePath("/admin/signups");
}

const WHATSAPP_PATTERN = /^[6-9]\d{9}$/;
const AGE_BANDS = ["18 to 30", "30 to 40", "40 to 50", "50 to 60", "60+"];
const PHONE_TYPES = ["iPhone", "Android"];
const HOME_FOOD_OPTIONS = ["Most meals", "About half", "Rarely"];
const AVAILABILITY_OPTIONS = ["Yes", "Not sure"];

export async function adminEditTesterDetailsAction(testerId: string, fields: AdminSignupEditFields) {
  if (!testerId) return { error: "Missing tester." };
  if (!fields.firstName.trim()) return { error: "First name can't be empty." };
  if (fields.whatsappNumber && !WHATSAPP_PATTERN.test(fields.whatsappNumber)) {
    return { error: "Enter a valid 10-digit Indian mobile number, or leave it blank." };
  }
  if (fields.ageBand && !AGE_BANDS.includes(fields.ageBand)) return { error: "Invalid age band." };
  if (fields.phoneType && !PHONE_TYPES.includes(fields.phoneType)) return { error: "Invalid phone type." };
  if (fields.homeFood && !HOME_FOOD_OPTIONS.includes(fields.homeFood)) return { error: "Invalid home food answer." };
  if (fields.availability && !AVAILABILITY_OPTIONS.includes(fields.availability)) {
    return { error: "Invalid availability answer." };
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fields.startDate)) return { error: "Invalid start date." };

  const tester = await getTesterById(testerId);
  if (!tester) return { error: "Tester not found." };

  await adminEditTesterAndSignup(testerId, fields);
  revalidatePath("/admin");
  revalidatePath("/admin/signups");
  revalidatePath(`/admin/testers/${tester.code}`);
  return { ok: true as const };
}

export async function acknowledgeDataDeletionRequestAction(testerId: string) {
  if (!testerId) return;
  await acknowledgeDataDeletionRequest(testerId);
  revalidatePath("/admin");
}

export async function resetTokenAction(testerId: string) {
  if (!testerId) return null;
  const updated = await resetTesterToken(testerId);
  revalidatePath("/admin");
  return updated ? { token: updated.token } : null;
}

export async function pauseTesterAction(testerId: string) {
  if (!testerId) return;
  await setTesterStatus(testerId, "paused");
  revalidatePath("/admin");
}

export async function resumeTesterAction(testerId: string) {
  if (!testerId) return;
  await setTesterStatus(testerId, "active");
  revalidatePath("/admin");
}

export async function deleteTesterAction(testerId: string, confirmCode: string) {
  if (!testerId) return { error: "Missing tester." };
  const tester = await getTesterById(testerId);
  if (!tester) return { error: "Tester not found." };
  if (confirmCode.trim() !== tester.code) {
    return { error: "That code doesn't match. Nothing was deleted." };
  }
  await deleteTesterCompletely(testerId);
  revalidatePath("/admin");
  return { ok: true as const };
}

// Deliberately does NOT write to digest_log, so a test send can never block
// the real nightly send for the same date. Always goes to DIGEST_TO only,
// never any other address, and the subject is marked TEST so it can't be
// mistaken for the real nightly digest.
export async function sendTestDigestAction(date: string) {
  const digestTo = process.env.DIGEST_TO;
  if (!digestTo) return { error: "DIGEST_TO is not set." };

  const digest = await buildDigest(date);
  const resend = new Resend(process.env.RESEND_API_KEY);
  const { error } = await resend.emails.send({
    from: "ThaliLens Alpha <onboarding@resend.dev>",
    to: digestTo,
    subject: `TEST: ${digest.subject}`,
    html: digest.html,
  });

  if (error) return { error: String(error) };
  return { ok: true as const };
}

function estimate(
  items: { name: string; portion: string; cooking?: string }[],
  caloriesRange: [number, number],
  caloriesBest: number,
  confidence: number
): MealEstimate {
  return {
    items,
    calories_range: caloriesRange,
    calories_best: caloriesBest,
    protein_g_range: [Math.round(caloriesBest * 0.03), Math.round(caloriesBest * 0.045)],
    carbs_g_range: [Math.round(caloriesBest * 0.1), Math.round(caloriesBest * 0.14)],
    fibre_g_range: [3, 7],
    confidence,
    confidence_reasons: confidence < 0.85 ? ["Portion size not fully visible"] : [],
    question: null,
    top_guesses: null,
  };
}

// Seeds two demo testers with a full history of meals, refills, water and
// activity spread across their own rolling 7-day windows, so B6's
// per-tester date logic (practice/live boundary, missed days, finishing
// soon, hasn't-started) can all be checked from the admin screens alone,
// with no need to sign in as a tester on a phone. No AI call is made —
// the estimates below are hand-written, not model output. Idempotent: if
// DEMO1 already exists, it does nothing rather than risk duplicating data.
export async function seedDemoTestersAction() {
  const existing = await getTesterByCode("DEMO1");
  if (existing) {
    return { error: "DEMO1 already exists — delete both demo testers first to reseed." };
  }

  const today = todayIST();

  // Priya: started 6 days ago, so today is her day 7 — almost finished,
  // with a mix of good days, a correction, a refill, a described entry, a
  // fully missed day, and today left untouched to show "not yet".
  const priya = await createTester("DEMO1", "Priya", "30 to 40", addDaysIST(today, -6));
  const d = (offset: number) => addDaysIST(priya.startDate!, offset);

  // Day 1 — a full, ordinary day.
  await createMeal({
    testerId: priya.id,
    date: d(0),
    slot: "breakfast",
    entryType: "photo",
    estimate: estimate([{ name: "Aloo paratha", portion: "2 pieces" }, { name: "Curd", portion: "1 katori" }], [420, 560], 490, 0.9),
    isPractice: false,
  });
  await createMeal({ testerId: priya.id, date: d(0), slot: "lunch", entryType: "photo", estimate: estimate([{ name: "Dal", portion: "1 katori" }, { name: "Rice", portion: "1 katori" }, { name: "Sabzi", portion: "1 katori" }], [480, 620], 550, 0.82), isPractice: false });
  await createMeal({ testerId: priya.id, date: d(0), slot: "dinner", entryType: "photo", estimate: estimate([{ name: "Roti", portion: "3 pieces" }, { name: "Paneer sabzi", portion: "1 katori" }], [500, 650], 570, 0.85), isPractice: false });
  await adjustWater(priya.id, d(0), 6 * 250);
  await addActivity({ testerId: priya.id, date: d(0), type: "Walk", minutes: 30, intensity: "Moderate", kcalBurned: 110, isRough: false });

  // Day 2 — a refill, a described (no-photo) lunch.
  const d2b = await createMeal({ testerId: priya.id, date: d(1), slot: "breakfast", entryType: "photo", estimate: estimate([{ name: "Poha", portion: "1 plate" }], [280, 360], 320, 0.88), isPractice: false });
  const before = mealRowToEstimate(d2b);
  const after = estimate([{ name: "Poha", portion: "1 plate" }, { name: "Roti", portion: "1 piece" }], [360, 450], 400, 0.85);
  await addRefillToMeal({ mealId: d2b.id, testerId: priya.id, text: "1 more roti", before, after, isLate: false });
  await createMeal({ testerId: priya.id, date: d(1), slot: "lunch", entryType: "described", estimate: estimate([{ name: "Dal rice and salad", portion: "described" }], [450, 580], 510, 0.55), isPractice: false });
  await createMeal({ testerId: priya.id, date: d(1), slot: "dinner", entryType: "photo", estimate: estimate([{ name: "Khichdi", portion: "1 bowl" }], [380, 480], 420, 0.8), isPractice: false });
  await adjustWater(priya.id, d(1), 4 * 250);

  // Day 3 — a corrected meal, a missed lunch, water not sent.
  const d3b = await createMeal({ testerId: priya.id, date: d(2), slot: "breakfast", entryType: "photo", estimate: estimate([{ name: "Idli", portion: "4 pieces" }, { name: "Sambar", portion: "1 katori" }], [300, 400], 350, 0.78), isPractice: false });
  await correctMealItems(d3b.id, [
    { name: "Idli", portion: "5 pieces" },
    { name: "Sambar", portion: "1 katori" },
    { name: "Coconut chutney", portion: "1 spoon" },
  ]);
  await createMeal({ testerId: priya.id, date: d(2), slot: "dinner", entryType: "photo", estimate: estimate([{ name: "Chapati", portion: "2 pieces" }, { name: "Chicken curry", portion: "1 katori" }], [520, 680], 600, 0.83), isPractice: false });

  // Day 4 — a full target-meeting day, with steps-based activity.
  await createMeal({ testerId: priya.id, date: d(3), slot: "breakfast", entryType: "photo", estimate: estimate([{ name: "Upma", portion: "1 plate" }], [300, 380], 340, 0.87), isPractice: false });
  await createMeal({ testerId: priya.id, date: d(3), slot: "lunch", entryType: "photo", estimate: estimate([{ name: "Rajma", portion: "1 katori" }, { name: "Rice", portion: "1 katori" }], [500, 640], 570, 0.84), isPractice: false });
  await createMeal({ testerId: priya.id, date: d(3), slot: "dinner", entryType: "photo", estimate: estimate([{ name: "Roti", portion: "3 pieces" }, { name: "Mixed veg", portion: "1 katori" }], [460, 600], 530, 0.86), isPractice: false });
  await adjustWater(priya.id, d(3), 8 * 250);
  await addActivity({ testerId: priya.id, date: d(3), type: "Jog", minutes: 40, intensity: "Hard", steps: 4000, kcalBurned: 390, isRough: false });

  // Day 5 — a fully missed day (nothing logged at all).

  // Day 6 — one described entry only, low water.
  await createMeal({ testerId: priya.id, date: d(5), slot: "breakfast", entryType: "described", estimate: estimate([{ name: "Cafe creme and a banana", portion: "described" }], [150, 220], 180, 0.6), isPractice: false });
  await adjustWater(priya.id, d(5), 2 * 250);

  // Day 7 (today) — deliberately left untouched, so Today/the board show
  // Priya's slots as "not yet" even though her test is about to finish.

  // Rahul: starts tomorrow, so today is his practice day — a single
  // practice-tagged entry, nothing else, to show the "hasn't started yet"
  // state cleanly.
  const rahul = await createTester("DEMO2", "Rahul", "20 to 30", addDaysIST(today, 1));
  await createMeal({
    testerId: rahul.id,
    date: today,
    slot: "breakfast",
    entryType: "photo",
    estimate: estimate([{ name: "Bread omelette", portion: "2 slices" }], [280, 360], 320, 0.89),
    isPractice: true,
  });

  revalidatePath("/admin");
  revalidatePath("/admin/board");
  revalidatePath("/admin/reports");
  revalidatePath("/admin/testers/DEMO1");
  revalidatePath("/admin/testers/DEMO2");
  return { ok: true as const };
}

// Part 1.2 of the portfolio-demo pivot: stops the alpha test without
// deleting anything. Safe to click more than once (pauseAllTesters only
// touches testers not already paused).
export async function pauseAllTestersAction() {
  const count = await pauseAllTesters();
  revalidatePath("/admin");
  return { pausedCount: count };
}
