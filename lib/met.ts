import metConfig from "@/config/met.json";

export const ACTIVITY_TYPES = Object.keys(metConfig.met);
export const INTENSITIES = Object.keys(metConfig.intensity_multiplier) as (
  | "Easy"
  | "Moderate"
  | "Hard"
)[];
export const TYPO_FLAG_MINUTES_PER_DAY = metConfig.typo_flag_minutes_per_day;

export function stepsToMinutes(steps: number): number {
  return steps / 100;
}

// Calories burned = MET x weight in kg x hours. Falls back to a default
// weight by sex (per SPEC.md T6) when the tester never gave one, flagging
// the result as rough.
export function computeCaloriesBurned(params: {
  type: string;
  minutes: number;
  intensity: string;
  sex?: string | null;
  weightKg?: string | null;
}): { kcalBurned: number; isRough: boolean } {
  const met = (metConfig.met as Record<string, number>)[params.type] ?? metConfig.met.Other;
  const multiplier =
    (metConfig.intensity_multiplier as Record<string, number>)[params.intensity] ?? 1;

  const parsedWeight = params.weightKg ? Number(params.weightKg) : NaN;
  const isRough = !parsedWeight || Number.isNaN(parsedWeight);
  const weight = isRough
    ? params.sex === "woman"
      ? metConfig.default_weight_kg.woman
      : params.sex === "man"
        ? metConfig.default_weight_kg.man
        : metConfig.default_weight_kg.other
    : parsedWeight;

  const hours = params.minutes / 60;
  const kcalBurned = Math.round(met * multiplier * weight * hours);
  return { kcalBurned, isRough };
}
