import { isAdminSession } from "@/lib/auth";
import { getAdminBadgeCounts } from "@/lib/data";
import { AdminNav } from "@/components/nav/AdminNav";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // /admin/login itself renders before any session cookie exists, so the
  // nav (which assumes a logged-in admin) is skipped until isAdminSession()
  // is true — each admin page still does its own redirect-to-login check.
  const isAdmin = await isAdminSession();
  if (!isAdmin) return <>{children}</>;

  // The nav's badges are supplementary — a slow or failed fetch for them
  // should never take down, or even meaningfully delay, the heavier admin
  // page underneath (A7 alone already fans out several queries per
  // tester), so this never blocks longer than a couple of seconds.
  const zeroBadges = { newSignups: 0, dinnerChecksWaiting: 0, depositsWaiting: 0, requestsOpen: 0 };
  const badges = await Promise.race([
    getAdminBadgeCounts().catch((err) => {
      console.error("getAdminBadgeCounts failed", err);
      return zeroBadges;
    }),
    new Promise<typeof zeroBadges>((resolve) => setTimeout(() => resolve(zeroBadges), 2500)),
  ]);
  return <AdminNav badges={badges}>{children}</AdminNav>;
}
