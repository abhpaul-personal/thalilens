"use server";

import { redirect } from "next/navigation";
import { getTesterToken } from "@/lib/auth";
import { getTesterByToken, completeSetup, logEvent } from "@/lib/data";
import { seedDemoWeek } from "@/lib/demoSeed";

// Part 4.1: two taps only — age band, then goal. Everything else (sex,
// weight, focus areas) takes the same safe defaults completeSetup already
// falls back to when they're left out, and usual meals default to all five.
export async function submitSetup(formData: FormData) {
  const token = await getTesterToken();
  if (!token) redirect("/link-needed");
  const tester = await getTesterByToken(token);
  if (!tester) redirect("/link-needed");
  if (tester.status === "paused") redirect("/paused");

  const ageBand = String(formData.get("ageBand") || "");
  const goal = String(formData.get("goal") || "");

  await completeSetup(tester.id, {
    firstName: tester.firstName,
    ageBand,
    sex: "prefer not to say",
    goal,
    focusAreas: [],
  });
  await logEvent(tester.id, "setup_completed", { ageBand, goal });

  if (tester.startDate) {
    await seedDemoWeek(tester.id, tester.startDate);
  }

  redirect("/today?offerTour=1");
}
