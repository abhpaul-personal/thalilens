# AI decisions

What the model actually does in ThaliLens, why it's scoped the way it is, and where the numbers come from. Written from the real code (`lib/ai/estimate.ts`, `lib/nutrition.ts`), not from memory of the design.

## Model and call shape

- Provider/model are env-driven (`MODEL_PROVIDER`, `MODEL_ID` in `lib/ai/estimate.ts`), defaulting to Anthropic's `claude-haiku-5-5` — a model swap is a config change, not a code change. Only `"anthropic"` is implemented.
- Every call forces structured output via Anthropic's tool-use (`tool_choice: {type: "tool", name: ...}`) against an explicit JSON schema, parsed with `zod` on the way back out (`mealEstimateSchema`). The model can't return free text here even if it wanted to.
- One retry on failure, a 25s timeout, and a single allowed module: `lib/ai/estimate.ts` is the only place in the app that calls a model, per `CLAUDE.md`. Everything else — Snap, refills, the sample-meal cache — goes through its three exported functions (`estimateMeal`, `estimateMealFromDescription`, `applyRefill`).

## Recognition only — the model never calculates calories

This is the single most load-bearing decision in the system, and it came from a concrete failure, not a hunch: asked to estimate 3 slices of white bread plus ~45g of peanut butter, the model correctly identified the items and grams but *invented* 650–850 kcal (best guess 740) for a meal that's actually about 505 kcal by the ingredient label values. It wasn't misreading the plate — it was guessing at an arithmetic problem (grams × kcal/100g, summed across items) that a model has no reliable way to get right from a photo alone.

So the model's job was narrowed to exactly what a photo *can* tell you: which foods, roughly how much of each (as a grams range), and how it's cooked. Every food item gets matched to a `food_id` from `config/foods.json`'s list (the prompt embeds the full food list so the model picks the closest real entry — `RECOGNITION_RULES` in `lib/ai/estimate.ts`); calories, protein, carbs and fibre are then computed in plain arithmetic from that food's `per100g` values and the grams the model gave (`lib/nutrition.ts`'s `resolveMeal`/`buildEstimate`). The model literally cannot return a calorie number for a matched item — the schema has no field for it.

The one escape hatch: if nothing on the food list is a reasonable match, `food_id` is set to the literal string `"unknown"` and the model gives its own rough `fallback_kcal_low/best/high` for *that one item only* — the one case where a model guess is unavoidable, and it's visibly marked `unverified` in the UI's breakdown rather than blended in silently.

## Confidence and the one-question flow

Confidence (0–1) reflects only how sure the model is of *the items and grams* — not of calories, which it doesn't estimate at all. Each estimate carries `confidence_reasons` (plain-language reasons the model gives for what lowered its confidence), surfaced in the "How this works" panel (`components/HowThisWorks.tsx`).

Below 0.85 confidence, the model may ask exactly one question about exactly one item, with 2–4 options, each carrying its own grams for that item — and only if a different answer would actually change the grams (if every plausible answer lands on the same weight, `question` must be `null`). This keeps the one-question UI honest: it's never asked just to seem thorough.

Below 0.60 confidence, the model also returns `top_guesses` — its top three guesses for the main dish — though the UI doesn't currently surface this field anywhere; it exists for future use (e.g. a "did you mean" chooser) and is persisted on the estimate if ever needed.

Thresholds (0.85 for the question, 0.60 for top_guesses) are hardcoded in the prompt text itself (`RECOGNITION_RULES`), not in a config value — changing them means changing the prompt.

## Refills: incremental, not a re-estimate

A refill note only asks the model to recognise what was *added* (`REFILL_SYSTEM_PROMPT`), not re-estimate the whole meal. The new items are merged into the meal's existing per-item breakdown and recalculated (`lib/nutrition.ts`'s `mergeRefillItems`) — a refill never touches the calorie math for food that was already logged. A refill also never asks a question and never returns top_guesses (both forced to `null`) — SPEC's one-question budget is per meal, not per refill.

There's a second, legacy refill path (`applyRefillLegacy`) still live for meals logged before this food-table split existed — those have no per-item breakdown to recalculate from, so their refills still work the old way: the model re-estimates the whole meal's JSON from scratch. New meals never take this path.

## Photos are never stored

A photo never reaches a database. It's resized client-side (`lib/resizeImage.ts`) to a base64 string, sent once to `/api/estimate`, forwarded once to the model as an inline image block, and discarded — the `meals` table (`lib/db/schema.ts`) has no image/photo-bytes column anywhere, and nothing in the request path writes the bytes to disk, object storage, or a log. This holds for sample-meal taps too (Part 6): the *file* lives in `public/samples/` as a static asset (not tester-uploaded), and only the model's structured response is cached (`sample_estimate_cache`), never the image itself.

## Not medical advice

Every report and the landing-page footer carry the line "Demo only. Not medical advice. Photos are never stored." (`lib/report.ts`'s `DEMO_FOOTER_LINE`). This is a genuine limitation, not boilerplate: the model's confidence and grams estimates are read from a single photo of home-cooked food with no scale, no lab analysis, and no guarantee the `config/foods.json` entry it matched to is actually representative of how that dish was cooked that day.
