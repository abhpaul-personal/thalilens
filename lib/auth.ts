import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "crypto";

export const TESTER_COOKIE = "tl_tester_token";
export const ADMIN_COOKIE = "tl_admin_session";

const ONE_YEAR = 60 * 60 * 24 * 365;

function sign(value: string): string {
  const secret = process.env.ADMIN_PASSWORD || "dev-secret";
  return createHmac("sha256", secret).update(value).digest("hex");
}

export async function setAdminSession() {
  const value = "admin";
  const sig = sign(value);
  const store = await cookies();
  store.set(ADMIN_COOKIE, `${value}.${sig}`, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 12,
  });
}

export async function clearAdminSession() {
  const store = await cookies();
  store.delete(ADMIN_COOKIE);
}

export async function isAdminSession(): Promise<boolean> {
  const store = await cookies();
  const raw = store.get(ADMIN_COOKIE)?.value;
  if (!raw) return false;
  const [value, sig] = raw.split(".");
  if (!value || !sig) return false;
  const expected = sign(value);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b) && value === "admin";
}

export function checkAdminPassword(password: string): boolean {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return false;
  const a = Buffer.from(password);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export async function setTesterCookie(token: string) {
  const store = await cookies();
  store.set(TESTER_COOKIE, token, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: ONE_YEAR,
  });
}

export async function getTesterToken(): Promise<string | null> {
  const store = await cookies();
  return store.get(TESTER_COOKIE)?.value ?? null;
}

export async function clearTesterCookie() {
  const store = await cookies();
  store.delete(TESTER_COOKIE);
}
