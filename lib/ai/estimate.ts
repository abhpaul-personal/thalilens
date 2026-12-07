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

// Prompt text used verbatim; the structure itself is now enforced by a
// forced tool call (see MEAL_ESTIMATE_TOOL below) instead of being pasted
// into the prompt as an example, which is more reliable than asking the
// model to format free text as JSON.
const MEAL_PHOTO_SYSTEM_PROMPT = MEAL_PHOTO_PROMPT_TEXT;

// Not in SPEC.md — added for meals the tester couldn't photograph (e.g.
// already finished, or a drink). Same output shape, but confidence should
// reflect that there's no visual check on portion size or hidden oil/ghee.
const MEAL_TEXT_ONLY_SYSTEM_PROMPT =
  "You are a nutrition estimator for Indian home food. The tester could not take a photo of this meal, so estimate from their written description and note alone. List each food item with your best guess of the dish, the portion (katori, number of rotis, pieces or grams) and how it was likely cooked. For the whole plate, give calories as a low to high range and a best estimate, and grams of protein, carbohydrates and fibre, each as a range. Use values from the Indian Food Composition Tables (IFCT 2017) where possible. Give a confidence score from 0 to 1 based on how specific and complete the description is; without a photo this should usually be lower than a comparable photo estimate. List what lowers confidence. If confidence is below 0.85, write the one question that would most improve the estimate, with 2 to 4 short answer options. If confidence is below 0.60, also give your top three guesses for the main dish.";

// The JSON schema zod validates against above, given to the model as a
// forced tool call's input_schema (Anthropic's structured output) rather
// than as prose or a pasted example — the model can't invent its own key
// names this way, and there's no free-text JSON to parse or get truncated.
const MEAL_ESTIMATE_INPUT_SCHEMA = {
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
    question: {
      anyOf: [
        { type: "null" },
        {
          type: "object",
          properties: {
            text: { type: "string" },
            options: { type: "array", items: { type: "string" } },
          },
          required: ["text", "options"],
        },
      ],
    },
    top_guesses: {
      anyOf: [{ type: "null" }, { type: "array", items: { type: "string" } }],
    },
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
    "question",
    "top_guesses",
  ],
};

const MEAL_ESTIMATE_TOOL_NAME = "submit_meal_estimate";

const MEAL_ESTIMATE_TOOL: Anthropic.Tool = {
  name: MEAL_ESTIMATE_TOOL_NAME,
  description: "Submit the structured meal estimate.",
  input_schema: MEAL_ESTIMATE_INPUT_SCHEMA,
};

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
          tools: [MEAL_ESTIMATE_TOOL],
          tool_choice: { type: "tool", name: MEAL_ESTIMATE_TOOL_NAME },
        }),
        TIMEOUT_MS
      );

      const toolUseBlock = response.content.find(
        (b) => b.type === "tool_use" && b.name === MEAL_ESTIMATE_TOOL_NAME
      );
      if (!toolUseBlock || toolUseBlock.type !== "tool_use") {
        throw new Error("No tool_use content in model response");
      }

      return mealEstimateSchema.parse(toolUseBlock.input);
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
