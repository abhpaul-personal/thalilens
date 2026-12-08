import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";
import { buildDigest } from "@/lib/digest";
import { getDigestLogForDate, markDigestSent } from "@/lib/data";
import { todayIST, testWindowStart, digestWindowEnd } from "@/lib/date";

// Vercel Cron sends the secret only in the Authorization header, never a
// query parameter, so it can't leak into access logs.
function isAuthorized(req: NextRequest): boolean {
  const expected = process.env.CRON_SECRET;
  if (!expected) return false;
  return req.headers.get("authorization") === `Bearer ${expected}`;
}

export async function GET(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const date = todayIST();
  if (date < testWindowStart() || date > digestWindowEnd()) {
    return NextResponse.json({ skipped: true, reason: "Outside the digest window.", date });
  }

  const existing = await getDigestLogForDate(date);
  if (existing) {
    return NextResponse.json({ skipped: true, reason: "Already sent for this date.", date });
  }

  const digest = await buildDigest(date);
  const digestTo = process.env.DIGEST_TO;
  if (!digestTo) {
    return NextResponse.json({ error: "DIGEST_TO is not set." }, { status: 500 });
  }

  const resend = new Resend(process.env.RESEND_API_KEY);
  const { error } = await resend.emails.send({
    from: "ThaliLens Alpha <onboarding@resend.dev>",
    to: digestTo,
    subject: digest.subject,
    html: digest.html,
  });

  if (error) {
    await markDigestSent(date, "failed");
    return NextResponse.json({ error: String(error) }, { status: 502 });
  }

  await markDigestSent(date, "sent");
  return NextResponse.json({ ok: true, date });
}
