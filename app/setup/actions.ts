"use server";

import { redirect } from "next/navigation";
import { getTesterToken } from "@/lib/auth";
import { getTesterByToken, completeSetup, logEvent } from "@/lib/data";

export async function submitSetup(formData: FormData) {
  const token = await getTesterToken();
  if (!token) redirect("/link-needed");
  const tester = await getTesterByToken(token);
  if (!tester) redirect("/link-needed");
  if (tester.status === "paused") redirect("/paused");

  const firstName = String(formData.get("firstName") || tester.firstName);
  const ageBand = String(formData.get("ageBand") || "");
  const sex = String(formData.get("sex") || "");
  const weightKg = String(formData.get("weightKg") || "").trim();
  const goal = String(formData.get("goal") || "");
  const focusAreas = formData.getAll("focusAreas").map(String);

  await completeSetup(tester.id, {
    firstName,
    ageBand,
    sex,
    weightKg: weightKg || undefined,
    goal,
    focusAreas,
  });
  await logEvent(tester.id, "setup_completed", { ageBand, sex, goal, focusAreas });
  redirect("/setup/targets");
}
