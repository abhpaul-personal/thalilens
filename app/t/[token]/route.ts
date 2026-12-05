import { NextRequest, NextResponse } from "next/server";
import { getTesterByToken, getConsentForTester, logEvent } from "@/lib/data";
import { setTesterCookie } from "@/lib/auth";

export async function GET(req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const tester = await getTesterByToken(token);

  if (!tester) {
    const url = req.nextUrl.clone();
    url.pathname = "/link-needed";
    return NextResponse.redirect(url);
  }

  if (tester.status === "paused") {
    const url = req.nextUrl.clone();
    url.pathname = "/paused";
    return NextResponse.redirect(url);
  }

  await setTesterCookie(tester.token);
  await logEvent(tester.id, "link_opened");

  const consent = await getConsentForTester(tester.id);
  const url = req.nextUrl.clone();
  if (!consent) {
    url.pathname = "/consent";
  } else if (!tester.goal) {
    url.pathname = "/setup";
  } else {
    url.pathname = "/today";
  }
  return NextResponse.redirect(url);
}
