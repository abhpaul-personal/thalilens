import tipsConfig from "@/config/tips.json";
import { SLOTS } from "@/lib/slots";

export type ReportTargets = { calories: number; protein_g: number; fibre_g: number; water_ml: number };

export type ReportMealInput = {
  slot: string;
  entryType: string;
  kcalBest: number;
  kcalLow: number;
  kcalHigh: number;
  proteinLow: number;
  proteinHigh: number;
  fibreLow: number;
  fibreHigh: number;
  isLate?: boolean;
};

export type ReportSkippedMealInput = { slot: string; reason: string };

export type DailyReport = {
  date: string;
  eatenKcalBest: number;
  eatenKcalRange: [number, number];
  targetKcal: number;
  burnedKcal: number;
  protein: { value: number; target: number };
  fibre: { value: number; target: number };
  water: { value: number; target: number };
  mealsBySlot: { slug: string; label: string; count: number; entryTypes: string[]; isLate: boolean }[];
  skippedMeals: { slug: string; label: string; reason: string }[];
  isFasting: boolean;
  tips: string[];
};

function round50(n: number): number {
  return Math.round(n / 50) * 50;
}

function mid(low: number, high: number): number {
  return (low + high) / 2;
}

export function computeDailyReport(input: {
  date: string;
  meals: ReportMealInput[];
  skippedMeals?: ReportSkippedMealInput[];
  isFasting?: boolean;
  burnedKcal: number;
  waterMl: number;
  targets: ReportTargets;
  hasActivityToday: boolean;
  hasActivityYesterday: boolean;
}): DailyReport {
  const { meals, targets } = input;
  const skippedMeals = input.skippedMeals ?? [];
  const isFasting = input.isFasting ?? false;

  const eatenKcalBest = round50(meals.reduce((sum, m) => sum + m.kcalBest, 0));
  const eatenKcalRange: [number, number] = [
    meals.reduce((sum, m) => sum + m.kcalLow, 0),
    meals.reduce((sum, m) => sum + m.kcalHigh, 0),
  ];
  const proteinValue = meals.reduce((sum, m) => sum + mid(m.proteinLow, m.proteinHigh), 0);
  const fibreValue = meals.reduce((sum, m) => sum + mid(m.fibreLow, m.fibreHigh), 0);

  const mealsBySlot = SLOTS.map((slot) => {
    const slotMeals = meals.filter((m) => m.slot === slot.slug);
    return {
      slug: slot.slug,
      label: slot.label,
      count: slotMeals.length,
      entryTypes: slotMeals.map((m) => m.entryType),
      isLate: slotMeals.some((m) => m.isLate),
    };
  });

  const skippedMealsOut = skippedMeals.map((s) => ({
    slug: s.slot,
    label: SLOTS.find((slot) => slot.slug === s.slot)?.label ?? s.slot,
    reason: s.reason,
  }));
  const anyAteCantRecall = skippedMeals.some((s) => s.reason === "Ate but can't recall");

  const waterPct = targets.water_ml > 0 ? input.waterMl / targets.water_ml : 1;

  let tips: string[];
  if (isFasting) {
    // Fasting day (SPEC.md): no calorie/protein/fibre tips at all, and never
    // anything suggesting eating more — just a gentle water line (if low)
    // and the fixed "Fasting day noted" line.
    tips = [];
    if (waterPct < 0.75) tips.push(tipsConfig.low_water);
    tips.push("Fasting day noted.");
  } else {
    tips = [];
    const proteinPct = targets.protein_g > 0 ? proteinValue / targets.protein_g : 1;
    const fibrePct = targets.fibre_g > 0 ? fibreValue / targets.fibre_g : 1;
    const overCalories = eatenKcalBest > targets.calories * 1.15;

    if (proteinPct < 0.8) tips.push(tipsConfig.low_protein);
    if (fibrePct < 0.7) tips.push(tipsConfig.low_fibre);
    if (waterPct < 0.75) tips.push(tipsConfig.low_water);
    if (!input.hasActivityToday && !input.hasActivityYesterday) tips.push(tipsConfig.no_activity_2_days);
    if (overCalories) tips.push(tipsConfig.over_calories);

    if (tips.length === 0) tips.push(tipsConfig.all_targets_met);
    tips = tips.slice(0, 3);
  }
  if (anyAteCantRecall) {
    tips.push("You marked a meal “Ate but can't recall” — today's totals may be a little low.");
  }

  const finalTips = tips;

  return {
    date: input.date,
    eatenKcalBest,
    eatenKcalRange,
    targetKcal: targets.calories,
    burnedKcal: Math.round(input.burnedKcal),
    protein: { value: Math.round(proteinValue), target: targets.protein_g },
    fibre: { value: Math.round(fibreValue), target: targets.fibre_g },
    water: { value: input.waterMl, target: targets.water_ml },
    mealsBySlot,
    skippedMeals: skippedMealsOut,
    isFasting,
    tips: finalTips,
  };
}

export const REPORT_FOOTER_LINE =
  "Estimates for general wellness, not medical advice. Check with a doctor before making medical decisions.";
export const ALPHA_BETA_LINE =
  "ThaliLens Alpha · web preview. iPhone and Android apps are coming in the beta phase.";

export function reportToPlainText(tester: { firstName: string }, report: DailyReport): string {
  const lines = [
    `ThaliLens Alpha — ${tester.firstName}'s day (${report.date})`,
    "",
    `Eaten: about ${report.eatenKcalBest} kcal (range ${report.eatenKcalRange[0]} to ${report.eatenKcalRange[1]})`,
    `Right for you: about ${report.targetKcal} kcal`,
    `Burned in activity: about ${report.burnedKcal} kcal`,
    `Protein: ${report.protein.value} g of ${report.protein.target} g`,
    `Fibre: ${report.fibre.value} g of ${report.fibre.target} g`,
    `Water: ${report.water.value} ml of ${report.water.target} ml`,
    "",
    "Meals logged today:",
    ...report.mealsBySlot.map((s) =>
      s.count > 0 ? `  ${s.label}: ${s.count} logged${s.isLate ? " (late)" : ""}` : `  ${s.label}: not logged`
    ),
    ...(report.skippedMeals.length > 0
      ? ["", "Skipped:", ...report.skippedMeals.map((s) => `  ${s.label}: ${s.reason}`)]
      : []),
    "",
    "For tomorrow:",
    ...report.tips.map((t) => `  - ${t}`),
    "",
    REPORT_FOOTER_LINE,
    ALPHA_BETA_LINE,
  ];
  return lines.join("\n");
}
