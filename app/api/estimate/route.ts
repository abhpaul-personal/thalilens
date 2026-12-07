import { NextRequest, NextResponse } from "next/server";
import { getTesterToken } from "@/lib/auth";
import { getTesterByToken, logEvent } from "@/lib/data";
import { estimateMeal, estimateMealFromDescription, EstimateError } from "@/lib/ai/estimate";

export async function POST(req: NextRequest) {
  const token = await getTesterToken();
  if (!token) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }
  const tester = await getTesterByToken(token);
  if (!tester || tester.status === "paused") {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }

  const body = (await req.json().catch(() => null)) as {
    imageBase64?: string;
    description?: string;
    note?: string;
  } | null;

  if (!body?.imageBase64 && !body?.description?.trim()) {
    return NextResponse.json({ error: "Missing photo or description." }, { status: 400 });
  }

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
