import Anthropic from "@anthropic-ai/sdk";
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

// The only module allowed to call a model API, per CLAUDE.md.
// MODEL_PROVIDER / MODEL_ID stay env-driven so switching providers or
// models later is a config change, not a code change. Only "anthropic"
// is implemented for the alpha.
const MODEL_PROVIDER = process.env.MODEL_PROVIDER || "anthropic";
const MODEL_ID = process.env.MODEL_ID || "claude-haiku-5-5";
const TIMEOUT_MS = 25_000;

// SPEC.md section 7, used verbatim.
const MEAL_PHOTO_PROMPT_TEXT =
  "You are a nutrition estimator for Indian home food. Look at this meal photo and the tester's note. List each food item with your best guess of the dish, the portion (katori, number of rotis, pieces or grams) and how it was likely cooked. For the whole plate, give calories as a low to high range and a best estimate, and grams of protein, carbohydrates and fibre, each as a range. Use values from the Indian Food Composition Tables (IFCT 2017) where possible. Give a confidence score from 0 to 1 based on visible factors only: whether each dish is recognisable, whether there is a reference for portion size, how much hidden oil or ghee is likely, and whether dishes are mixed. List what lowers confidence. If confidence is below 0.85, write the one question that would most improve the estimate, with 2 to 4 short answer options. If confidence is below 0.60, also give your top three guesses for the main dish. Reply only with JSON in the given schema.";

// SPEC.md section 8, the schema the prose above refers to as "the given
// schema" — it has to be given to the model, not just described, or every
// response comes back with the model's own invented key names.
const MEAL_ESTIMATE_JSON_SCHEMA = `{
  "items": [{"name": "dal tadka", "portion": "1 katori", "cooking": "tempered with ghee"}],
  "calories_range": [540, 660],
  "calories_best": 600,
  "protein_g_range": [18, 22],
  "carbs_g_range": [85, 100],
  "fibre_g_range": [9, 12],
  "confidence": 0.78,
  "confidence_reasons": ["oil level not visible"],
  "question": {"text": "How much oil went in?", "options": ["Low", "Normal", "High"]},
  "top_guesses": null
}`;

const MEAL_PHOTO_SYSTEM_PROMPT = `${MEAL_PHOTO_PROMPT_TEXT}\n\nReply with JSON matching exactly this shape (same keys, same nesting, no extra keys):\n${MEAL_ESTIMATE_JSON_SCHEMA}`;

// Not in SPEC.md — added for meals the tester couldn't photograph (e.g.
// already finished, or a drink). Same output shape, but confidence should
// reflect that there's no visual check on portion size or hidden oil/ghee.
const MEAL_TEXT_ONLY_PROMPT_TEXT =
  "You are a nutrition estimator for Indian home food. The tester could not take a photo of this meal, so estimate from their written description and note alone. List each food item with your best guess of the dish, the portion (katori, number of rotis, pieces or grams) and how it was likely cooked. For the whole plate, give calories as a low to high range and a best estimate, and grams of protein, carbohydrates and fibre, each as a range. Use values from the Indian Food Composition Tables (IFCT 2017) where possible. Give a confidence score from 0 to 1 based on how specific and complete the description is; without a photo this should usually be lower than a comparable photo estimate. List what lowers confidence. If confidence is below 0.85, write the one question that would most improve the estimate, with 2 to 4 short answer options. If confidence is below 0.60, also give your top three guesses for the main dish.";

const MEAL_TEXT_ONLY_SYSTEM_PROMPT = `${MEAL_TEXT_ONLY_PROMPT_TEXT}\n\nReply with JSON matching exactly this shape (same keys, same nesting, no extra keys):\n${MEAL_ESTIMATE_JSON_SCHEMA}`;

function refillPrompt(currentEstimate: MealEstimate, refillText: string): string {
  return `This is a refill for the same meal. Current estimate: ${JSON.stringify(
    currentEstimate
  )}. Refill: "${refillText}". Match each item to dishes already identified where possible, add the new portions, and return the updated JSON for the whole meal. Do not ask a question. Set \`question\` to null.`;
}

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

function extractJsonText(text: string): string {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  if (fenced) return fenced[1].trim();
  // No closing fence (e.g. the response was cut off) — still strip a leading
  // ``` or ```json marker so the rest can be attempted as JSON.
  return text.trim().replace(/^```(?:json)?\s*/i, "").trim();
}

function client(): Anthropic {
  return new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
}

async function callModel(
  systemPrompt: string,
  userContent: Anthropic.MessageParam["content"]
): Promise<MealEstimate> {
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
        }),
        TIMEOUT_MS
      );

      const textBlock = response.content.find((b) => b.type === "text");
      if (!textBlock || textBlock.type !== "text") {
        throw new Error("No text content in model response");
      }

      const parsed = JSON.parse(extractJsonText(textBlock.text));
      return mealEstimateSchema.parse(parsed);
    } catch (err) {
      lastError = err;
      if (err instanceof EstimateError) throw err;
      // Retry once on invalid/unparseable JSON; otherwise fall through to throw below.
      console.error(
        `[estimate] attempt ${attempt + 1} failed:`,
        err instanceof Error ? err.message : err,
        err && typeof err === "object" && "status" in err
          ? `status=${(err as { status?: unknown }).status}`
          : ""
      );
    }
  }

  throw new EstimateError(
    "We couldn't read that plate just now. Please try again.",
    lastError
  );
}

export async function estimateMeal(
  imageBase64: string,
  note: string | undefined,
  _testerContext: TesterContext
): Promise<MealEstimate> {
  const userText = note?.trim()
    ? `Tester's note: ${note.trim()}`
    : "No note from the tester.";

  return callModel(MEAL_PHOTO_SYSTEM_PROMPT, [
    {
      type: "image",
      source: { type: "base64", media_type: "image/jpeg", data: imageBase64 },
    },
    { type: "text", text: userText },
  ]);
}

export async function estimateMealFromDescription(
  description: string,
  note: string | undefined,
  _testerContext: TesterContext
): Promise<MealEstimate> {
  const parts = [`Tester's description of the meal: ${description.trim()}`];
  parts.push(note?.trim() ? `Tester's note: ${note.trim()}` : "No additional note from the tester.");

  return callModel(MEAL_TEXT_ONLY_SYSTEM_PROMPT, [
    { type: "text", text: parts.join(" ") },
  ]);
}

export async function applyRefill(
  currentEstimate: MealEstimate,
  refillText: string
): Promise<MealEstimate> {
  return callModel(MEAL_PHOTO_SYSTEM_PROMPT, [
    { type: "text", text: refillPrompt(currentEstimate, refillText) },
  ]);
}
