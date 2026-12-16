"use server";

import { readFile } from "fs/promises";
import path from "path";
import { getTesterToken } from "@/lib/auth";
import { getTesterByToken, getCachedSampleEstimate, cacheSampleEstimate } from "@/lib/data";
import { estimateMeal } from "@/lib/ai/estimate";
import { getSampleMeal } from "@/lib/samples";
import type { MealEstimate } from "@/lib/ai/estimate";
import type { ResolvedItem } from "@/lib/nutrition";

// Part 6.3: "Try a sample meal" — runs the real estimator (still the one
// allowed AI entry point, lib/ai/estimate.ts) and caches the result per
// sample for 24h, so repeated taps during a demo don't re-call the model.
export async function runSampleEstimateAction(
  sampleId: string
): Promise<{ estimate: MealEstimate; breakdown: ResolvedItem[] } | { error: string }> {
  const token = await getTesterToken();
  if (!token) return { error: "Not signed in." };
  const tester = await getTesterByToken(token);
  if (!tester || tester.status === "paused") return { error: "Not signed in." };

  const sample = getSampleMeal(sampleId);
  if (!sample) return { error: "Sample not found." };

  const cached = await getCachedSampleEstimate(sampleId);
  if (cached) return cached;

  try {
    const bytes = await readFile(path.join(process.cwd(), "public", "samples", sample.file));
    const imageBase64 = bytes.toString("base64");
    const { estimate, breakdown } = await estimateMeal(imageBase64, undefined, {
      goal: tester.goal,
      focusAreas: tester.focusAreas as string[] | null,
    });
    await cacheSampleEstimate(sampleId, estimate, breakdown);
    return { estimate, breakdown };
  } catch {
    return { error: "Couldn't load that sample. Please try again." };
  }
}
