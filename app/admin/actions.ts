"use server";

import { revalidatePath } from "next/cache";
import { Resend } from "resend";
import {
  createTester,
  resetTesterToken,
  getTesterById,
  setTesterStatus,
  deleteTesterCompletely,
} from "@/lib/data";
import { buildDigest } from "@/lib/digest";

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

// Deliberately does NOT write to digest_log, so a test send can never block
// the real nightly send for the same date. Always goes to DIGEST_TO only,
// never any other address, and the subject is marked TEST so it can't be
// mistaken for the real nightly digest.
export async function sendTestDigestAction(date: string) {
  const digestTo = process.env.DIGEST_TO;
  if (!digestTo) return { error: "DIGEST_TO is not set." };

  const digest = await buildDigest(date);
  const resend = new Resend(process.env.RESEND_API_KEY);
  const { error } = await resend.emails.send({
    from: "ThaliLens Alpha <onboarding@resend.dev>",
    to: digestTo,
    subject: `TEST: ${digest.subject}`,
    html: digest.html,
  });

  if (error) return { error: String(error) };
  return { ok: true as const };
}
