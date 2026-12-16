import { NextRequest, NextResponse } from "next/server";
import { getTesterToken } from "@/lib/auth";
import { getTesterByToken, logEvent, countEstimateCallsToday } from "@/lib/data";
import { estimateMeal, estimateMealFromDescription, EstimateError } from "@/lib/ai/estimate";
import { todayIST, istDateRangeUtc } from "@/lib/date";

const PER_TESTER_DAILY_LIMIT = 15;
const GLOBAL_DAILY_LIMIT = 300;
const PER_IP_DAILY_LIMIT = 20;
const DEMO_LIMIT_MESSAGE = "Demo limit reached for today, try a sample meal";

function clientIp(req: NextRequest): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}

export async function POST(req: NextRequest) {
  const token = await getTesterToken();
  if (!token) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }
  const tester = await getTesterByToken(token);
  if (!tester || tester.status === "paused") {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }

  const ip = clientIp(req);
  const { global, tester: testerCalls, perIp } = await countEstimateCallsToday(
    istDateRangeUtc(todayIST()),
    tester.id,
    ip
  );
  if (global >= GLOBAL_DAILY_LIMIT || testerCalls >= PER_TESTER_DAILY_LIMIT || perIp >= PER_IP_DAILY_LIMIT) {
    return NextResponse.json({ error: DEMO_LIMIT_MESSAGE }, { status: 429 });
  }

  const body = (await req.json().catch(() => null)) as {
    imageBase64?: string;
    description?: string;
    note?: string;
  } | null;

  if (!body?.imageBase64 && !body?.description?.trim()) {
    return NextResponse.json({ error: "Missing photo or description." }, { status: 400 });
  }

  await logEvent(tester.id, "estimate_called", { ip });

  try {
    const context = { goal: tester.goal, focusAreas: tester.focusAreas as string[] | null };
    const estimate = body.imageBase64
      ? await estimateMeal(body.imageBase64, body.note, context)
      : await estimateMealFromDescription(body.description!, body.note, context);
    return NextResponse.json(estimate);
  } catch (err) {
    const message =
      err instanceof EstimateError
        ? err.friendlyMessage
        : "Something went wrong. Please try again.";
    // Surfaced in the nightly digest's "Problems" section (B4 A8).
    await logEvent(tester.id, "estimate_failed", {
      mode: body.imageBase64 ? "photo" : "described",
    });
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
