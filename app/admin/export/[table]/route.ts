import { NextRequest, NextResponse } from "next/server";
import { isAdminSession } from "@/lib/auth";
import { db } from "@/lib/db";
import * as schema from "@/lib/db/schema";
import { toCsv } from "@/lib/csv";

const EXPORTABLE: Record<string, (typeof schema)[keyof typeof schema]> = {
  testers: schema.testers,
  consents: schema.consents,
  meals: schema.meals,
  refills: schema.refills,
  activities: schema.activities,
  day_status: schema.dayStatus,
  dinner_checks: schema.dinnerChecks,
  deposits: schema.deposits,
  survey_responses: schema.surveyResponses,
  spot_checks: schema.spotChecks,
  events: schema.events,
  signups: schema.signups,
  digest_log: schema.digestLog,
  skipped_meals: schema.skippedMeals,
};

export async function GET(_req: NextRequest, { params }: { params: Promise<{ table: string }> }) {
  if (!(await isAdminSession())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { table: tableName } = await params;
  const table = EXPORTABLE[tableName];
  if (!table) {
    return NextResponse.json({ error: "Unknown table." }, { status: 404 });
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const rows = await db.select().from(table as any);
  const csv = toCsv(rows as Record<string, unknown>[]);
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${tableName}.csv"`,
    },
  });
}
