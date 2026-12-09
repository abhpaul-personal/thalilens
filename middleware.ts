import { NextRequest, NextResponse } from "next/server";

const TESTER_COOKIE = "tl_tester_token";
const ADMIN_COOKIE = "tl_admin_session";

const TESTER_PROTECTED_PREFIXES = ["/consent", "/setup", "/today", "/report", "/about", "/log", "/week-summary"];

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (pathname.startsWith("/admin") && pathname !== "/admin/login") {
    const hasAdmin = req.cookies.get(ADMIN_COOKIE);
    if (!hasAdmin) {
      const url = req.nextUrl.clone();
      url.pathname = "/admin/login";
      return NextResponse.redirect(url);
    }
  }

  if (TESTER_PROTECTED_PREFIXES.some((p) => pathname.startsWith(p))) {
    const hasTester = req.cookies.get(TESTER_COOKIE);
    if (!hasTester) {
      const url = req.nextUrl.clone();
      url.pathname = "/link-needed";
      return NextResponse.redirect(url);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/consent/:path*",
    "/setup/:path*",
    "/today/:path*",
    "/report/:path*",
    "/about/:path*",
    "/log/:path*",
    "/week-summary/:path*",
  ],
};
