"use server";

import { revalidatePath } from "next/cache";
import {
  createTester,
  resetTesterToken,
  getTesterById,
  setTesterStatus,
  deleteTesterCompletely,
} from "@/lib/data";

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

export async function pauseTesterAction(testerId: string) {
  if (!testerId) return;
  await setTesterStatus(testerId, "paused");
  revalidatePath("/admin");
}

export async function resumeTesterAction(testerId: string) {
  if (!testerId) return;
  await setTesterStatus(testerId, "active");
  revalidatePath("/admin");
}

export async function deleteTesterAction(testerId: string, confirmCode: string) {
  if (!testerId) return { error: "Missing tester." };
  const tester = await getTesterById(testerId);
  if (!tester) return { error: "Tester not found." };
  if (confirmCode.trim() !== tester.code) {
    return { error: "That code doesn't match. Nothing was deleted." };
  }
  await deleteTesterCompletely(testerId);
  revalidatePath("/admin");
  return { ok: true as const };
}
