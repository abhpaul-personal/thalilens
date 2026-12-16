import { isAdminSession } from "@/lib/auth";
import { AdminNav } from "@/components/nav/AdminNav";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // /admin/login itself renders before any session cookie exists, so the
  // nav (which assumes a logged-in admin) is skipped until isAdminSession()
  // is true — each admin page still does its own redirect-to-login check.
  const isAdmin = await isAdminSession();
  if (!isAdmin) return <>{children}</>;

  return <AdminNav>{children}</AdminNav>;
}
