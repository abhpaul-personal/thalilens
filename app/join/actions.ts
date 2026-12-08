"use server";

import { redirect } from "next/navigation";
import { createTester, nextSignupCode, listTesters, createSignup } from "@/lib/data";
import { todayIST, latestStartDate } from "@/lib/date";

const MAX_SIGNUPS = 40;

export async function joinAction(formData: FormData) {
  const firstName = String(formData.get("firstName") || "").trim();
  const ageBand = String(formData.get("ageBand") || "").trim() || undefined;

  if (!firstName) return { error: "Please enter your first name." };

  const today = todayIST();
  if (today > latestStartDate()) {
    return { error: "Sign-ups have closed for ThaliLens Alpha this round. Thanks for your interest!" };
  }

  const all = await listTesters();
  const signupCount = all.filter((t) => t.code.startsWith("J")).length;
  if (signupCount >= MAX_SIGNUPS) {
    return { error: "Sign-ups have closed for ThaliLens Alpha this round. Thanks for your interest!" };
  }

  const code = await nextSignupCode();
  const tester = await createTester(code, firstName, ageBand);
  await createSignup(tester.id, firstName, ageBand);
  redirect(`/join/done?token=${tester.token}`);
}
