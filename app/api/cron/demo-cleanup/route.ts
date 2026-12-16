import { NextRequest, NextResponse } from "next/server";
import { listExpiredDemoTesters, deleteTesterCompletely } from "@/lib/data";

function isAuthorized(req: NextRequest): boolean {
  const expected = process.env.CRON_SECRET;
  if (!expected) return false;
  return req.headers.get("authorization") === `Bearer ${expected}`;
}

// Part 4.5: deletes every demo account ("DEMO-" code prefix) older than 7
// days. The one tester kept from the alpha test has no such prefix, so it's
// never touched here.
export async function GET(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const expired = await listExpiredDemoTesters(7);
  for (const tester of expired) {
    await deleteTesterCompletely(tester.id);
  }
  return NextResponse.json({ deleted: expired.length });
}
