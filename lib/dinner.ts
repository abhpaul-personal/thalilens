import portionsConfig from "@/config/portions.json";

export type DinnerCounts = {
  roti: number;
  katoriDal: number;
  katoriSabzi: number;
  katoriRice: number;
  spoonGheeOrOil: number;
};

const KCAL_PER_UNIT = portionsConfig.kcal_per_unit as Record<keyof DinnerCounts, number>;

// Turns the tester's own portion counts into a suggested reference kcal
// figure (SPEC.md T8 dinner check), saved as a spot_checks row with source
// "tester count" for the admin to confirm in A4.
export function computeDinnerReferenceKcal(counts: DinnerCounts): number {
  return (Object.keys(KCAL_PER_UNIT) as (keyof DinnerCounts)[]).reduce(
    (sum, key) => sum + (counts[key] || 0) * KCAL_PER_UNIT[key],
    0
  );
}
