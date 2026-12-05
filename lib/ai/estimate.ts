import { z } from "zod";

export const mealEstimateSchema = z.object({
  items: z.array(
    z.object({
      name: z.string(),
      portion: z.string(),
      cooking: z.string().optional(),
    })
  ),
  calories_range: z.tuple([z.number(), z.number()]),
  calories_best: z.number(),
  protein_g_range: z.tuple([z.number(), z.number()]),
  carbs_g_range: z.tuple([z.number(), z.number()]),
  fibre_g_range: z.tuple([z.number(), z.number()]),
  confidence: z.number().min(0).max(1),
  confidence_reasons: z.array(z.string()),
  question: z
    .object({
      text: z.string(),
      options: z.array(z.string()),
    })
    .nullable(),
  top_guesses: z.array(z.string()).nullable(),
});

export type MealEstimate = z.infer<typeof mealEstimateSchema>;

export type TesterContext = {
  goal?: string | null;
  focusAreas?: string[] | null;
};

// Implemented in B2. This is the only module allowed to call a model API,
// per CLAUDE.md. MODEL_PROVIDER / MODEL_ID stay env-driven so switching
// providers or models later is a config change, not a code change.
export async function estimateMeal(
  _imageBase64: string,
  _note: string | undefined,
  _testerContext: TesterContext
): Promise<MealEstimate> {
  throw new Error("estimateMeal is not implemented until B2");
}

export async function applyRefill(
  _currentEstimate: MealEstimate,
  _refillText: string
): Promise<MealEstimate> {
  throw new Error("applyRefill is not implemented until B2");
}
