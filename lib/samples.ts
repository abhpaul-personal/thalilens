import { existsSync } from "fs";
import path from "path";

export type SampleMeal = { id: string; label: string; file: string };

// Part 6.1. Labels exactly as given; file presence is checked at render
// time so a missing file just hides its thumbnail instead of breaking Snap.
export const SAMPLE_MEALS: SampleMeal[] = [
  { id: "thali", label: "Thali", file: "thali.jpg" },
  { id: "dal-paneer-rice", label: "Dal, paneer and rice", file: "dal-paneer-rice.jpg" },
  { id: "poha", label: "Poha", file: "poha.jpg" },
  { id: "paratha-gravy", label: "Paratha with gravy", file: "paratha-gravy.jpg" },
  { id: "protein-shake", label: "Protein shake", file: "protein-shake.jpg" },
];

export function availableSampleMeals(): SampleMeal[] {
  return SAMPLE_MEALS.filter((s) => existsSync(path.join(process.cwd(), "public", "samples", s.file)));
}

export function getSampleMeal(id: string): SampleMeal | undefined {
  return SAMPLE_MEALS.find((s) => s.id === id);
}
