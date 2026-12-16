"use server";

import { redirect } from "next/navigation";
import { nanoid } from "nanoid";
import { createTester, logEvent } from "@/lib/data";
import { setTesterCookie } from "@/lib/auth";
import { addDaysIST, todayIST } from "@/lib/date";

// "Try the demo" (Part 4.1): creates a bare tester instantly, no form.
// startDate is set 4 days in the past so the existing week-calendar day
// math renders today as day 5 of the seeded week with zero new code.
// code's "DEMO-" prefix is what the Part 4.5 cleanup cron keys off of.
export async function createDemoAccount() {
  const startDate = addDaysIST(todayIST(), -4);
  const code = `DEMO-${nanoid(6)}`;
  const tester = await createTester(code, "Guest", undefined, startDate);
  await setTesterCookie(tester.token);
  await logEvent(tester.id, "demo_account_created");
  redirect("/setup");
}
