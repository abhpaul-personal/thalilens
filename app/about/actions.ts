"use server";

import { redirect } from "next/navigation";
import { getTesterToken, clearTesterCookie } from "@/lib/auth";
import { getTesterByToken, deleteTesterCompletely } from "@/lib/data";
import { resetDemoWeek } from "@/lib/demoSeed";

async function requireTester() {
  const token = await getTesterToken();
  if (!token) redirect("/link-needed");
  const tester = await getTesterByToken(token);
  if (!tester) redirect("/link-needed");
  return tester;
}

// Part 4.4: "Reset demo" re-seeds the same sample week from scratch.
export async function resetDemoAction() {
  const tester = await requireTester();
  if (tester.startDate) {
    await resetDemoWeek(tester.id, tester.startDate);
  }
  return { ok: true as const };
}

// Part 4.4: "Delete my demo data" deletes the account immediately — unlike
// the old alpha-test request-a-deletion queue, there's no admin to ask.
export async function deleteMyDemoDataAction() {
  const tester = await requireTester();
  await deleteTesterCompletely(tester.id);
  await clearTesterCookie();
  redirect("/");
}
