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

export async function resetTokenAction(testerId: string) {
  if (!testerId) return null;
  const updated = await resetTesterToken(testerId);
  revalidatePath("/admin");
  return updated ? { token: updated.token } : null;
}
