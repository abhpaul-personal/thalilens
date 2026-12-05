import targetsConfig from "@/config/targets.json";

type TargetSet = { calories: number; protein_g: number; fibre_g: number; water_ml: number };

export function computeTargets(sex: string | null | undefined, goal: string | null | undefined): TargetSet {
  const base =
    (sex && (targetsConfig.base as Record<string, TargetSet>)[sex]) ||
    targetsConfig.base["prefer not to say"];
  const adj =
    (goal && (targetsConfig.goal_adjustment as Record<string, TargetSet>)[goal]) ||
    targetsConfig.goal_adjustment["Eat better"];
  const floor = targetsConfig.safe_floor;

  return {
    calories: Math.max(floor.calories, base.calories + adj.calories),
    protein_g: Math.max(floor.protein_g, base.protein_g + adj.protein_g),
    fibre_g: Math.max(floor.fibre_g, base.fibre_g + adj.fibre_g),
    water_ml: Math.max(floor.water_ml, base.water_ml + adj.water_ml),
  };
}

export const targetsSourceLine = targetsConfig.source_line;
