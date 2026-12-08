import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import foodsData from "@/config/foods.json";
import {
  resolveMeal,
  mergeRefillItems,
  type RecognitionResult,
  type RecognitionItem,
  type ResolvedItem,
} from "@/lib/nutrition";

// The stored/displayed shape of an estimate, whichever method produced it
// (see estimate_method on the meals table). `items` is always a display
// list (name/portion/cooking) — the richer per-item grams/food_id/kcal
// breakdown used by the "table" method lives separately, in a meal's
// `breakdown` column (see lib/nutrition.ts's ResolvedItem).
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
      itemIndex: z.number(),
      options: z.array(
        z.object({
          label: z.string(),
          gramsLow: z.number(),
          gramsBest: z.number(),
          gramsHigh: z.number(),
        })
      ),
    })
    .nullable(),
  top_guesses: z.array(z.string()).nullable(),
});

export type MealEstimate = z.infer<typeof mealEstimateSchema>;

export type TesterContext = {
  goal?: string | null;
  focusAreas?: string[] | null;
};

// The only module allowed to call a model API, per CLAUDE.md.
// MODEL_PROVIDER / MODEL_ID stay env-driven so switching providers or
// models later is a config change, not a code change. Only "anthropic"
// is implemented for the alpha.
const MODEL_PROVIDER = process.env.MODEL_PROVIDER || "anthropic";
const MODEL_ID = process.env.MODEL_ID || "claude-haiku-5-5";
const TIMEOUT_MS = 25_000;

// --- Estimation method (SPEC.md "Estimation method" section) ---
//
// The model's job is recognition only: which foods, roughly how much, how
// cooked. It never returns calories or macros for a known food — those
// are calculated by the app from config/foods.json (see lib/nutrition.ts).
// A spot check showed why: asked to estimate 3 slices of white bread plus
// ~45g peanut butter, the model correctly identified the items and grams
// but invented 650-850 kcal (best 740) for a meal that's actually about
// 505 kcal by the label values — it was guessing at calories it was never
// equipped to calculate, not misreading the plate.

const FOOD_LIST_FOR_PROMPT = (foodsData as { foods: { id: string; name: string }[] }).foods
  .map((f) => `${f.id}: ${f.name}`)
  .join("; ");

const RECOGNITION_RULES = `You never estimate, calculate, or state calories, kcal, protein, carbs or fibre yourself — another part of the system looks those up from a food table and calculates them from the grams you give. Your only job is recognising what's on the plate and roughly how much of it there is.

For each food item, give: a food_id from this list if it matches (use the closest match, e.g. a specific dal maps to the closest dal on the list): ${FOOD_LIST_FOR_PROMPT}. If nothing on the list is a reasonable match, set food_id to exactly "unknown" and instead give your own rough fallback_kcal_low/best/high for just that one item (your best guess, since there's no table entry for it) — only do this for items you set to "unknown".

For every item also give a short portion_label a person would recognise (e.g. "2 pieces", "1 katori", "3 slices") and grams_low/grams_best/grams_high — your best estimate of the actual weight in grams, as a range. Note cooking style (e.g. "deep fried", "with ghee", "sauteed in oil") whenever it's visible or likely, since that affects the calorie range even though you don't calculate it.

Give an overall confidence score from 0 to 1 based only on how sure you are of the items and their grams (not calories, which you don't estimate). List what lowers confidence.

If confidence is below 0.85, you may ask exactly one question, about exactly one item, whose answer changes only that item's grams — nothing else. The question must have 2 to 4 options, each with its own grams_low/grams_best/grams_high for that one item (for example "How much peanut butter per slice?" with options "Thin (1 tsp)", "Normal (1 tbsp)", "Thick (2 tbsp)", each carrying different grams). Only ask if a different answer would actually change the grams — if every plausible answer leads to the same grams, set question to null. If confidence is below 0.60, also give your top three guesses for the main dish in top_guesses.`;

const MEAL_PHOTO_SYSTEM_PROMPT = `You are recognising food in a photo of an Indian home meal, for a nutrition app. Look at this meal photo and the tester's note. ${RECOGNITION_RULES}`;

const MEAL_TEXT_ONLY_SYSTEM_PROMPT = `You are recognising food from a tester's written description of an Indian home meal, for a nutrition app — they could not take a photo. ${RECOGNITION_RULES} Without a photo, your confidence should usually be lower than a comparable photo would give, since you can't see portion size or hidden oil/ghee directly.`;

const REFILL_SYSTEM_PROMPT = `You are recognising ONLY the extra food described in a refill note for an Indian home meal, for a nutrition app — not the whole meal, just what was added. ${RECOGNITION_RULES} A refill never asks a question and never gives top_guesses — set both to null, and set confidence to how sure you are of the added items alone.`;

const RECOGNITION_ITEM_SCHEMA = {
  type: "object" as const,
  properties: {
    food_id: { type: "string" },
    name: { type: "string" },
    portion_label: { type: "string" },
    grams_low: { type: "number" },
    grams_best: { type: "number" },
    grams_high: { type: "number" },
    cooking: { type: "string" },
    fallback_kcal_low: { type: "number" },
    fallback_kcal_best: { type: "number" },
    fallback_kcal_high: { type: "number" },
  },
  required: ["food_id", "name", "portion_label", "grams_low", "grams_best", "grams_high"],
};

const RECOGNITION_INPUT_SCHEMA = {
  type: "object" as const,
  properties: {
    items: { type: "array", items: RECOGNITION_ITEM_SCHEMA },
    confidence: { type: "number", minimum: 0, maximum: 1 },
    confidence_reasons: { type: "array", items: { type: "string" } },
    question: {
      anyOf: [
        { type: "null" },
        {
          type: "object",
          properties: {
            text: { type: "string" },
            item_index: { type: "number" },
            options: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  label: { type: "string" },
                  grams_low: { type: "number" },
                  grams_best: { type: "number" },
                  grams_high: { type: "number" },
                },
                required: ["label", "grams_low", "grams_best", "grams_high"],
              },
            },
          },
          required: ["text", "item_index", "options"],
        },
      ],
    },
    top_guesses: {
      anyOf: [{ type: "null" }, { type: "array", items: { type: "string" } }],
    },
  },
  required: ["items", "confidence", "confidence_reasons", "question", "top_guesses"],
};

const RECOGNITION_TOOL_NAME = "submit_recognition";

const RECOGNITION_TOOL: Anthropic.Tool = {
  name: RECOGNITION_TOOL_NAME,
  description: "Submit the recognised food items (no calories).",
  input_schema: RECOGNITION_INPUT_SCHEMA,
};

const REFILL_ITEMS_INPUT_SCHEMA = {
  type: "object" as const,
  properties: {
    items: { type: "array", items: RECOGNITION_ITEM_SCHEMA },
  },
  required: ["items"],
};

const REFILL_ITEMS_TOOL_NAME = "submit_refill_items";

const REFILL_ITEMS_TOOL: Anthropic.Tool = {
  name: REFILL_ITEMS_TOOL_NAME,
  description: "Submit the recognised added food items for this refill (no calories).",
  input_schema: REFILL_ITEMS_INPUT_SCHEMA,
};

export class EstimateError extends Error {
  friendlyMessage: string;
  constructor(friendlyMessage: string, cause?: unknown) {
    super(friendlyMessage, { cause });
    this.friendlyMessage = friendlyMessage;
    this.name = "EstimateError";
  }
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new EstimateError("That's taking too long. Please try again.")),
      ms
    );
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

function client(): Anthropic {
  return new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
}

async function callModelTool<T>(
  systemPrompt: string,
  userContent: Anthropic.MessageParam["content"],
  tool: Anthropic.Tool,
  parse: (input: unknown) => T
): Promise<T> {
  if (MODEL_PROVIDER !== "anthropic") {
    throw new EstimateError(
      `Unsupported MODEL_PROVIDER "${MODEL_PROVIDER}". Only "anthropic" is implemented.`
    );
  }

  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await withTimeout(
        client().messages.create({
          model: MODEL_ID,
          max_tokens: 2048,
          system: systemPrompt,
          messages: [{ role: "user", content: userContent }],
          tools: [tool],
          tool_choice: { type: "tool", name: tool.name },
        }),
        TIMEOUT_MS
      );

      const toolUseBlock = response.content.find(
        (b) => b.type === "tool_use" && b.name === tool.name
      );
      if (!toolUseBlock || toolUseBlock.type !== "tool_use") {
        throw new Error("No tool_use content in model response");
      }

      return parse(toolUseBlock.input);
    } catch (err) {
      lastError = err;
      if (err instanceof EstimateError) throw err;
      console.error(
        `[estimate] attempt ${attempt + 1} failed:`,
        err instanceof Error ? err.message : err,
        err && typeof err === "object" && "status" in err
          ? `status=${(err as { status?: unknown }).status}`
          : ""
      );
    }
  }

  throw new EstimateError("We couldn't read that plate just now. Please try again.", lastError);
}

function parseRecognitionResult(input: unknown): RecognitionResult {
  return input as RecognitionResult;
}

function parseRefillItems(input: unknown): RecognitionItem[] {
  return (input as { items: RecognitionItem[] }).items;
}

export async function estimateMeal(
  imageBase64: string,
  note: string | undefined,
  _testerContext: TesterContext
): Promise<{ estimate: MealEstimate; breakdown: ResolvedItem[] }> {
  const userText = note?.trim() ? `Tester's note: ${note.trim()}` : "No note from the tester.";

  const recognition = await callModelTool(
    MEAL_PHOTO_SYSTEM_PROMPT,
    [
      { type: "image", source: { type: "base64", media_type: "image/jpeg", data: imageBase64 } },
      { type: "text", text: userText },
    ],
    RECOGNITION_TOOL,
    parseRecognitionResult
  );
  return resolveMeal(recognition);
}

export async function estimateMealFromDescription(
  description: string,
  note: string | undefined,
  _testerContext: TesterContext
): Promise<{ estimate: MealEstimate; breakdown: ResolvedItem[] }> {
  const parts = [`Tester's description of the meal: ${description.trim()}`];
  parts.push(note?.trim() ? `Tester's note: ${note.trim()}` : "No additional note from the tester.");

  const recognition = await callModelTool(
    MEAL_TEXT_ONLY_SYSTEM_PROMPT,
    [{ type: "text", text: parts.join(" ") }],
    RECOGNITION_TOOL,
    parseRecognitionResult
  );
  return resolveMeal(recognition);
}

// Refills map to food_id and grams the same way a fresh meal does (lib/
// nutrition.ts's mergeRefillItems), then get recalculated — never a full
// re-estimate of the whole meal's calories.
export async function applyRefill(
  existingBreakdown: ResolvedItem[],
  existingConfidence: number,
  refillText: string
): Promise<{ estimate: MealEstimate; breakdown: ResolvedItem[] }> {
  const newItems = await callModelTool(
    REFILL_SYSTEM_PROMPT,
    [{ type: "text", text: `Refill note: "${refillText}"` }],
    REFILL_ITEMS_TOOL,
    parseRefillItems
  );
  return mergeRefillItems(existingBreakdown, newItems, existingConfidence);
}

// --- Legacy path, unchanged, for meals logged before this change ---
//
// Existing meals (estimate_method = "model") have no breakdown to recalc
// from, so their refills keep working the old way: the model re-estimates
// the whole meal's calories from the running JSON. New meals never use
// this — see estimateMeal/estimateMealFromDescription/applyRefill above.

const LEGACY_MEAL_ESTIMATE_INPUT_SCHEMA = {
  type: "object" as const,
  properties: {
    items: {
      type: "array",
      items: {
        type: "object",
        properties: {
          name: { type: "string" },
          portion: { type: "string" },
          cooking: { type: "string" },
        },
        required: ["name", "portion"],
      },
    },
    calories_range: { type: "array", items: { type: "number" }, minItems: 2, maxItems: 2 },
    calories_best: { type: "number" },
    protein_g_range: { type: "array", items: { type: "number" }, minItems: 2, maxItems: 2 },
    carbs_g_range: { type: "array", items: { type: "number" }, minItems: 2, maxItems: 2 },
    fibre_g_range: { type: "array", items: { type: "number" }, minItems: 2, maxItems: 2 },
    confidence: { type: "number", minimum: 0, maximum: 1 },
    confidence_reasons: { type: "array", items: { type: "string" } },
  },
  required: [
    "items",
    "calories_range",
    "calories_best",
    "protein_g_range",
    "carbs_g_range",
    "fibre_g_range",
    "confidence",
    "confidence_reasons",
  ],
};

const legacyMealEstimateSchema = z.object({
  items: z.array(z.object({ name: z.string(), portion: z.string(), cooking: z.string().optional() })),
  calories_range: z.tuple([z.number(), z.number()]),
  calories_best: z.number(),
  protein_g_range: z.tuple([z.number(), z.number()]),
  carbs_g_range: z.tuple([z.number(), z.number()]),
  fibre_g_range: z.tuple([z.number(), z.number()]),
  confidence: z.number().min(0).max(1),
  confidence_reasons: z.array(z.string()),
});

export type LegacyMealEstimate = z.infer<typeof legacyMealEstimateSchema> & {
  question: null;
  top_guesses: string[] | null;
};

const LEGACY_TOOL_NAME = "submit_meal_estimate";

const LEGACY_TOOL: Anthropic.Tool = {
  name: LEGACY_TOOL_NAME,
  description: "Submit the structured meal estimate.",
  input_schema: LEGACY_MEAL_ESTIMATE_INPUT_SCHEMA,
};

function legacyRefillPrompt(current: LegacyMealEstimate, refillText: string): string {
  return `This is a refill for the same meal. Current estimate: ${JSON.stringify(
    current
  )}. Refill: "${refillText}". Match each item to dishes already identified where possible, add the new portions, and return the updated JSON for the whole meal.`;
}

export async function applyRefillLegacy(
  currentEstimate: LegacyMealEstimate,
  refillText: string
): Promise<LegacyMealEstimate> {
  const parsed = await callModelTool(
    "You are a nutrition estimator for Indian home food, updating a meal's totals after a refill. Use values from the Indian Food Composition Tables (IFCT 2017) where possible.",
    [{ type: "text", text: legacyRefillPrompt(currentEstimate, refillText) }],
    LEGACY_TOOL,
    (input) => legacyMealEstimateSchema.parse(input)
  );
  return { ...parsed, question: null, top_guesses: null };
}
