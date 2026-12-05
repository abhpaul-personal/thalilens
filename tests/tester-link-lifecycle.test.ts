import { describe, it, expect, afterAll } from "vitest";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { testers } from "@/lib/db/schema";
import { createTester, getTesterByToken, resetTesterToken } from "@/lib/data";

// Regression test for the Dec 2026 bug report: resetting a tester's link
// must invalidate the old token and the new token must work immediately.
// Needs a real DATABASE_URL with network access (run on your machine or in
// CI after `vercel env pull`); skipped automatically where that's not set,
// e.g. inside a network-restricted sandbox.
const hasDb = !!process.env.DATABASE_URL;

describe.skipIf(!hasDb)("tester link lifecycle", () => {
  let testerId: string;

  afterAll(async () => {
    if (testerId) {
      await db.delete(testers).where(eq(testers.id, testerId));
    }
  });

  it("a valid link signs the tester in", async () => {
    const created = await createTester(`TEST-${Date.now()}`, "Test Tester");
    testerId = created.id;

    const found = await getTesterByToken(created.token);
    expect(found?.id).toBe(created.id);
  });

  it("reset invalidates the old link and the new link works", async () => {
    const [before] = await db.select().from(testers).where(eq(testers.id, testerId));
    const oldToken = before.token;

    const updated = await resetTesterToken(testerId);
    expect(updated?.token).toBeTruthy();
    expect(updated?.token).not.toBe(oldToken);

    const byOldToken = await getTesterByToken(oldToken);
    expect(byOldToken).toBeNull();

    const byNewToken = await getTesterByToken(updated!.token);
    expect(byNewToken?.id).toBe(testerId);
  });
});
