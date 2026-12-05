"use server";

import { revalidatePath } from "next/cache";
import { createTester, resetTesterToken } from "@/lib/data";

export async function createTesterAction(formData: FormData) {
  const code = String(formData.get("code") || "").trim();
  const firstName = String(formData.get("firstName") || "").trim();
  const ageBand = String(formData.get("ageBand") || "").trim() || undefined;

  if (!code || !firstName) return;

  await createTester(code, firstName, ageBand);
  revalidatePath("/admin");
}

export async function resetTokenAction(formData: FormData) {
  const testerId = String(formData.get("testerId") || "");
  if (!testerId) return;
  await resetTesterToken(testerId);
  revalidatePath("/admin");
}
