"use server";

import { redirect } from "next/navigation";
import { getTesterToken } from "@/lib/auth";
import { getTesterByToken, recordConsent, logEvent } from "@/lib/data";

export async function agreeToConsent() {
  const token = await getTesterToken();
  if (!token) redirect("/link-needed");
  const tester = await getTesterByToken(token);
  if (!tester) redirect("/link-needed");
  if (tester.status === "paused") redirect("/paused");

  await recordConsent(tester.id);
  await logEvent(tester.id, "consent_agreed");
  redirect("/setup");
}
