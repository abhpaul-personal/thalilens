import { createMeal, skipMeal, markFastingDay, clearTesterLoggingData } from "@/lib/data";
import { addDaysIST, todayIST } from "@/lib/date";
import { resolveItem, buildEstimate, type RecognitionItem } from "@/lib/nutrition";
import { SLOTS } from "@/lib/slots";

// Builds a meal estimate straight from the food table — no AI call, so this
// never touches lib/ai/estimate.ts, and numbers stay consistent run to run.
function estimateFromFoods(items: { foodId: string; name: string; portionLabel: string; gramsBest: number }[]) {
  const breakdown = items.map((it) =>
    resolveItem({
      food_id: it.foodId,
      name: it.name,
      portion_label: it.portionLabel,
      grams_low: Math.round(it.gramsBest * 0.85),
      grams_best: it.gramsBest,
      grams_high: Math.round(it.gramsBest * 1.15),
    } satisfies RecognitionItem)
  );
  const estimate = buildEstimate(breakdown, 0.9, ["Matched against the food table."], null, null);
  return { estimate, breakdown };
}

const BREAKFAST = () =>
  estimateFromFoods([
    { foodId: "poha", name: "Poha", portionLabel: "1 plate", gramsBest: 200 },
    { foodId: "tea_with_milk_sugar", name: "Tea with milk and sugar", portionLabel: "1 cup", gramsBest: 150 },
  ]);
const LUNCH = () =>
  estimateFromFoods([
    { foodId: "rice_white_cooked", name: "Rice", portionLabel: "1 bowl", gramsBest: 180 },
    { foodId: "dal_toor_cooked", name: "Dal", portionLabel: "1 bowl", gramsBest: 150 },
    { foodId: "sabzi_mixed_veg", name: "Mixed veg sabzi", portionLabel: "1 bowl", gramsBest: 120 },
  ]);
const SNACK = () =>
  estimateFromFoods([
    { foodId: "tea_with_milk_sugar", name: "Tea with milk and sugar", portionLabel: "1 cup", gramsBest: 150 },
    { foodId: "biscuit_plain", name: "Biscuits", portionLabel: "4 biscuits", gramsBest: 40 },
  ]);
const DINNER = () =>
  estimateFromFoods([
    { foodId: "roti_wheat", name: "Roti", portionLabel: "3 rotis", gramsBest: 120 },
    { foodId: "paneer_sabzi", name: "Paneer sabzi", portionLabel: "1 bowl", gramsBest: 130 },
    { foodId: "curd_plain", name: "Curd", portionLabel: "1 bowl", gramsBest: 100 },
  ]);

async function logFull(testerId: string, date: string, opts?: { lateSlot?: string; skipSlot?: string }) {
  for (const slot of SLOTS) {
    if (slot.slug === "drinks") continue;
    if (opts?.skipSlot === slot.slug) continue;
    const build = slot.slug === "breakfast" ? BREAKFAST : slot.slug === "lunch" ? LUNCH : slot.slug === "evening-snack" ? SNACK : DINNER;
    const { estimate, breakdown } = build();
    const isLate = opts?.lateSlot === slot.slug;
    await createMeal({
      testerId,
      date,
      slot: slot.slug,
      entryType: "described",
      estimate,
      breakdown,
      estimateMethod: "table",
      isPractice: false,
      isLate,
      hoursLate: isLate ? 3 : null,
    });
  }
}

// Seeds a realistic 5-day week ending today (today as day 5), reusing the
// existing week-calendar day math unchanged: day 1 logged normally, day 2
// has one meal added late, day 3 has one meal skipped, day 4 is a fasting
// day, and today has only breakfast and lunch logged — matching whatever
// the tile for "today" already renders with no new code.
export async function seedDemoWeek(testerId: string, startDate: string) {
  const day1 = startDate;
  const day2 = addDaysIST(startDate, 1);
  const day3 = addDaysIST(startDate, 2);
  const day4 = addDaysIST(startDate, 3);
  const today = todayIST();

  await logFull(testerId, day1);
  await logFull(testerId, day2, { lateSlot: "dinner" });

  await logFull(testerId, day3, { skipSlot: "evening-snack" });
  await skipMeal(testerId, day3, "evening-snack", "I usually don't have this meal");

  await markFastingDay(
    testerId,
    day4,
    SLOTS.map((s) => s.slug)
  );

  const breakfast = BREAKFAST();
  await createMeal({
    testerId,
    date: today,
    slot: "breakfast",
    entryType: "described",
    estimate: breakfast.estimate,
    breakdown: breakfast.breakdown,
    estimateMethod: "table",
    isPractice: false,
  });
  const lunch = LUNCH();
  await createMeal({
    testerId,
    date: today,
    slot: "lunch",
    entryType: "described",
    estimate: lunch.estimate,
    breakdown: lunch.breakdown,
    estimateMethod: "table",
    isPractice: false,
  });
}

// "Reset demo" (About): wipe this tester's logging data and seed it again,
// same as a fresh "Try the demo" week.
export async function resetDemoWeek(testerId: string, startDate: string) {
  await clearTesterLoggingData(testerId);
  await seedDemoWeek(testerId, startDate);
}
