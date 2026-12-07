import { NextRequest, NextResponse } from "next/server";
import { getTesterToken } from "@/lib/auth";
import { getTesterByToken } from "@/lib/data";
import { estimateMeal, EstimateError } from "@/lib/ai/estimate";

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
    note?: string;
  } | null;

  if (!body?.imageBase64) {
    return NextResponse.json({ error: "Missing photo." }, { status: 400 });
  }

  try {
    const estimate = await estimateMeal(body.imageBase64, body.note, {
      goal: tester.goal,
      focusAreas: tester.focusAreas as string[] | null,
    });
    return NextResponse.json(estimate);
  } catch (err) {
    const message =
      err instanceof EstimateError
        ? err.friendlyMessage
        : "Something went wrong. Please try again.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
