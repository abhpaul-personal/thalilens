import { db } from "@/lib/db";
import { testers, consents, dayStatus, events } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import { computeTargets } from "@/lib/targets";

export const CONSENT_TEXT_VERSION = "v1-2026-12-05";

export async function listTesters() {
  return db.select().from(testers).orderBy(testers.createdAt);
}

export async function createTester(code: string, firstName: string, ageBand?: string) {
  const token = nanoid(22);
  const [row] = await db
    .insert(testers)
    .values({ code, firstName, token, ageBand })
    .returning();
  return row;
}

export async function resetTesterToken(testerId: string) {
  const token = nanoid(22);
  const [row] = await db
    .update(testers)
    .set({ token })
    .where(eq(testers.id, testerId))
    .returning();
  return row;
}

export async function getTesterByToken(token: string) {
  const [row] = await db.select().from(testers).where(eq(testers.token, token));
  return row ?? null;
}

export async function getTesterById(id: string) {
  const [row] = await db.select().from(testers).where(eq(testers.id, id));
  return row ?? null;
}

export async function getConsentForTester(testerId: string) {
  const [row] = await db.select().from(consents).where(eq(consents.testerId, testerId));
  return row ?? null;
}

export async function recordConsent(testerId: string) {
  await db.insert(consents).values({ testerId, textVersion: CONSENT_TEXT_VERSION });
}

export async function completeSetup(
  testerId: string,
  setup: {
    firstName: string;
    ageBand: string;
    sex: string;
    weightKg?: string;
    goal: string;
    focusAreas: string[];
  }
) {
  const targets = computeTargets(setup.sex, setup.goal);
  const [row] = await db
    .update(testers)
    .set({
      firstName: setup.firstName,
      ageBand: setup.ageBand,
      sex: setup.sex,
      weightKg: setup.weightKg,
      goal: setup.goal,
      focusAreas: setup.focusAreas,
      targets,
    })
    .where(eq(testers.id, testerId))
    .returning();
  return row;
}

export async function logEvent(testerId: string | null, name: string, props?: Record<string, unknown>) {
  await db.insert(events).values({ testerId, name, props });
}

export async function setTesterStatus(testerId: string, status: "active" | "paused") {
  const [row] = await db
    .update(testers)
    .set({ status })
    .where(eq(testers.id, testerId))
    .returning();
  return row;
}

// Permanently removes a tester and every row referencing them, atomically.
// Each table a tester's data can live in (as of the current schema) is
// listed here; a later build step that adds a new per-tester table (meals,
// refills, water_logs, activities, dinner_checks, deposits,
// survey_responses) must add a matching delete to this batch.
export async function deleteTesterCompletely(testerId: string) {
  await db.batch([
    db.delete(events).where(eq(events.testerId, testerId)),
    db.delete(dayStatus).where(eq(dayStatus.testerId, testerId)),
    db.delete(consents).where(eq(consents.testerId, testerId)),
    db.delete(testers).where(eq(testers.id, testerId)),
  ]);
}
