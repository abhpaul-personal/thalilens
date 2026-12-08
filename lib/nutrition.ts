import foodsData from "@/config/foods.json";
import type { MealEstimate } from "@/lib/ai/estimate";

export type Food = {
  id: string;
  name: string;
  source: string;
  defaultPortion?: string;
  defaultGrams?: number;
  per100g: { kcal: number; protein: number; carbs: number; fibre: number };
};

const FOODS = (foodsData as { foods: Food[]; portions: Record<string, number> }).foods;
const PORTIONS = (foodsData as { foods: Food[]; portions: Record<string, number> }).portions;
const FOOD_BY_ID = new Map(FOODS.map((f) => [f.id, f]));

export function getFood(id: string): Food | undefined {
  return FOOD_BY_ID.get(id);
}

export function portionGrams(name: string): number | undefined {
  return PORTIONS[name];
}

export function allFoods(): Food[] {
  return FOODS;
}

// The model recognises items and grams only — it never invents calories.
// food_id must be one of config/foods.json's ids, or the literal
// "unknown" when the dish genuinely isn't on the list.
export type RecognitionItem = {
  food_id: string;
  name: string;
  portion_label: string;
  grams_low: number;
  grams_best: number;
  grams_high: number;
  cooking?: string;
  // Only used when food_id is "unknown" — a rough model guess for just
  // this item's calories, since there's no table entry to calculate from.
  fallback_kcal_low?: number;
  fallback_kcal_best?: number;
  fallback_kcal_high?: number;
};

export type RecognitionQuestionOption = {
  label: string;
  grams_low: number;
  grams_best: number;
  grams_high: number;
};

export type RecognitionQuestion = {
  text: string;
  item_index: number;
  options: RecognitionQuestionOption[];
};

export type RecognitionResult = {
  items: RecognitionItem[];
  confidence: number;
  confidence_reasons: string[];
  question: RecognitionQuestion | null;
  top_guesses: string[] | null;
};

export type ResolvedItem = {
  name: string;
  foodId: string | null;
  portionLabel: string;
  gramsLow: number;
  gramsBest: number;
  gramsHigh: number;
  cooking?: string;
  // True when food_id was "unknown" and this item's calories came from the
  // model's own fallback guess rather than config/foods.json.
  unverified: boolean;
  kcalLow: number;
  kcalBest: number;
  kcalHigh: number;
  proteinLow: number;
  proteinHigh: number;
  carbsLow: number;
  carbsHigh: number;
  fibreLow: number;
  fibreHigh: number;
};

// A flat addition to the high end of an item's range when the cooking
// style suggests oil/ghee that wouldn't be fully visible in a photo —
// about one teaspoon's worth (5 g x 9 kcal/g), rounded.
const HIDDEN_OIL_KCAL = 45;
const OIL_GHEE_KEYWORDS = ["fried", "ghee", "oil", "tadka", "butter", "sauteed", "roast"];

function likelyHiddenOil(cooking?: string): boolean {
  if (!cooking) return false;
  const c = cooking.toLowerCase();
  return OIL_GHEE_KEYWORDS.some((k) => c.includes(k));
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function sum(ns: number[]): number {
  return ns.reduce((a, b) => a + b, 0);
}

// Turns one recognised item into real numbers: looked up from
// config/foods.json and scaled by grams for a known food_id, or the
// model's own fallback guess (flagged unverified) otherwise.
export function resolveItem(item: RecognitionItem): ResolvedItem {
  const food = item.food_id !== "unknown" ? getFood(item.food_id) : undefined;
  const widen = likelyHiddenOil(item.cooking);
  const base = {
    name: item.name,
    portionLabel: item.portion_label,
    gramsLow: item.grams_low,
    gramsBest: item.grams_best,
    gramsHigh: item.grams_high,
    cooking: item.cooking,
  };

  if (food) {
    const at = (g: number) => (food.per100g.kcal * g) / 100;
    return {
      ...base,
      foodId: food.id,
      unverified: false,
      kcalLow: Math.round(at(item.grams_low)),
      kcalBest: Math.round(at(item.grams_best)),
      kcalHigh: Math.round(at(item.grams_high) + (widen ? HIDDEN_OIL_KCAL : 0)),
      proteinLow: round1((food.per100g.protein * item.grams_low) / 100),
      proteinHigh: round1((food.per100g.protein * item.grams_high) / 100),
      carbsLow: round1((food.per100g.carbs * item.grams_low) / 100),
      carbsHigh: round1((food.per100g.carbs * item.grams_high) / 100),
      fibreLow: round1((food.per100g.fibre * item.grams_low) / 100),
      fibreHigh: round1((food.per100g.fibre * item.grams_high) / 100),
    };
  }

  const low = item.fallback_kcal_low ?? item.fallback_kcal_best ?? 0;
  const best = item.fallback_kcal_best ?? low;
  const high = (item.fallback_kcal_high ?? best) + (widen ? HIDDEN_OIL_KCAL : 0);
  return {
    ...base,
    foodId: null,
    unverified: true,
    kcalLow: low,
    kcalBest: best,
    kcalHigh: high,
    proteinLow: 0,
    proteinHigh: 0,
    carbsLow: 0,
    carbsHigh: 0,
    fibreLow: 0,
    fibreHigh: 0,
  };
}

// Sums a breakdown into the stored/displayed MealEstimate shape. Any
// unverified item both gets its own confidence_reasons line and caps the
// overall confidence, per SPEC.md's estimation method section.
export function buildEstimate(
  breakdown: ResolvedItem[],
  modelConfidence: number,
  modelReasons: string[],
  question: MealEstimate["question"],
  topGuesses: string[] | null
): MealEstimate {
  const unverifiedItems = breakdown.filter((b) => b.unverified);
  const reasons = [...modelReasons];
  for (const b of unverifiedItems) {
    reasons.push(`${b.name}: not in the food list, used a rough estimate (unverified)`);
  }
  const confidence = unverifiedItems.length > 0 ? Math.min(modelConfidence, 0.75) : modelConfidence;

  return {
    items: breakdown.map((b) => ({ name: b.name, portion: b.portionLabel, cooking: b.cooking })),
    calories_range: [
      Math.round(sum(breakdown.map((b) => b.kcalLow))),
      Math.round(sum(breakdown.map((b) => b.kcalHigh))),
    ],
    calories_best: Math.round(sum(breakdown.map((b) => b.kcalBest))),
    protein_g_range: [round1(sum(breakdown.map((b) => b.proteinLow))), round1(sum(breakdown.map((b) => b.proteinHigh)))],
    carbs_g_range: [round1(sum(breakdown.map((b) => b.carbsLow))), round1(sum(breakdown.map((b) => b.carbsHigh)))],
    fibre_g_range: [round1(sum(breakdown.map((b) => b.fibreLow))), round1(sum(breakdown.map((b) => b.fibreHigh)))],
    confidence,
    confidence_reasons: reasons,
    question,
    top_guesses: topGuesses,
  };
}

export function resolveMeal(r: RecognitionResult): { estimate: MealEstimate; breakdown: ResolvedItem[] } {
  const breakdown = r.items.map(resolveItem);
  const question: MealEstimate["question"] = r.question
    ? {
        text: r.question.text,
        itemIndex: r.question.item_index,
        options: r.question.options.map((o) => ({
          label: o.label,
          gramsLow: o.grams_low,
          gramsBest: o.grams_best,
          gramsHigh: o.grams_high,
        })),
      }
    : null;
  const estimate = buildEstimate(breakdown, r.confidence, r.confidence_reasons, question, r.top_guesses);
  return { estimate, breakdown };
}

function scaleFallbackKcal(kcal: number, fromGrams: number, toGrams: number): number {
  if (fromGrams <= 0) return kcal;
  return Math.round((kcal / fromGrams) * toGrams);
}

// Deterministically applies the tester's answer to the one item the
// question was about, recalculates from the new grams, and clears the
// question — no model call, so there's no way for the answer to make the
// model invent a different number for everything else. Takes the same
// camelCase option shape the tester's app sees on estimate.question.options
// (MealEstimate's display shape), not the raw snake_case model output.
export function applyQuestionAnswer(
  breakdown: ResolvedItem[],
  confidence: number,
  itemIndex: number,
  option: { label: string; gramsLow: number; gramsBest: number; gramsHigh: number }
): { estimate: MealEstimate; breakdown: ResolvedItem[] } {
  const target = breakdown[itemIndex];
  const resolved = resolveItem({
    food_id: target.foodId ?? "unknown",
    name: target.name,
    portion_label: target.portionLabel,
    grams_low: option.gramsLow,
    grams_best: option.gramsBest,
    grams_high: option.gramsHigh,
    cooking: target.cooking,
    fallback_kcal_low: target.unverified
      ? scaleFallbackKcal(target.kcalLow, target.gramsBest, option.gramsLow)
      : undefined,
    fallback_kcal_best: target.unverified
      ? scaleFallbackKcal(target.kcalBest, target.gramsBest, option.gramsBest)
      : undefined,
    fallback_kcal_high: target.unverified
      ? scaleFallbackKcal(target.kcalHigh, target.gramsBest, option.gramsHigh)
      : undefined,
  });
  const updated = breakdown.map((b, i) => (i === itemIndex ? resolved : b));
  const estimate = buildEstimate(updated, confidence, [], null, null);
  return { estimate, breakdown: updated };
}

// Refills map to food_id and grams the same way a fresh meal does, then
// get added to the matching existing item (same food_id) or appended as a
// new one — never a full re-estimate of the whole meal.
export function mergeRefillItems(
  breakdown: ResolvedItem[],
  newItems: RecognitionItem[],
  confidence: number
): { estimate: MealEstimate; breakdown: ResolvedItem[] } {
  const merged = [...breakdown];
  for (const raw of newItems) {
    const resolved = resolveItem(raw);
    const existingIdx = resolved.foodId ? merged.findIndex((m) => m.foodId === resolved.foodId) : -1;
    if (existingIdx >= 0) {
      const existing = merged[existingIdx];
      merged[existingIdx] = resolveItem({
        food_id: resolved.foodId!,
        name: existing.name,
        portion_label: `${existing.portionLabel} + ${resolved.portionLabel}`,
        grams_low: existing.gramsLow + resolved.gramsLow,
        grams_best: existing.gramsBest + resolved.gramsBest,
        grams_high: existing.gramsHigh + resolved.gramsHigh,
        cooking: existing.cooking ?? resolved.cooking,
      });
    } else {
      merged.push(resolved);
    }
  }
  const estimate = buildEstimate(merged, confidence, [], null, null);
  return { estimate, breakdown: merged };
}
