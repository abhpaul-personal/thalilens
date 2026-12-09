"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutGrid, UserPlus, FileText, MoreHorizontal } from "lucide-react";
import clsx from "@/lib/clsx";
import { Logo } from "@/components/ui/Logo";

type Badges = {
  newSignups: number;
  dinnerChecksWaiting: number;
  depositsWaiting: number;
  requestsOpen: number;
};

function Badge({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <span className="bg-amber text-ink text-[11px] font-semibold px-[7px] rounded-full leading-[18px]">
      {count}
    </span>
  );
}

const GROUPS: { label: string; items: { label: string; href: string; badge?: keyof Badges }[] }[] = [
  {
    label: "Daily",
    items: [
      { label: "Board", href: "/admin/board" },
      { label: "Sign-ups", href: "/admin/signups", badge: "newSignups" },
      { label: "Tester reports", href: "/admin/reports" },
    ],
  },
  {
    label: "Checks",
    items: [
      { label: "Dinner checks", href: "/admin/dinner-checks", badge: "dinnerChecksWaiting" },
      { label: "Deposits", href: "/admin/deposits", badge: "depositsWaiting" },
      { label: "Spot checks", href: "/admin/spot-checks" },
    ],
  },
  {
    label: "Overview",
    items: [
      { label: "Results", href: "/admin/results" },
      { label: "Testers", href: "/admin" },
      { label: "Requests", href: "/admin/requests", badge: "requestsOpen" },
    ],
  },
];

const MOBILE_TABS: { label: string; href: string; icon: typeof LayoutGrid; badge?: keyof Badges }[] = [
  { label: "Board", href: "/admin/board", icon: LayoutGrid },
  { label: "Sign-ups", href: "/admin/signups", icon: UserPlus, badge: "newSignups" },
  { label: "Reports", href: "/admin/reports", icon: FileText },
];

const MORE_ITEMS = [
  { label: "Dinner checks", href: "/admin/dinner-checks", badge: "dinnerChecksWaiting" as const },
  { label: "Deposits", href: "/admin/deposits", badge: "depositsWaiting" as const },
  { label: "Spot checks", href: "/admin/spot-checks" },
  { label: "Results", href: "/admin/results" },
  { label: "Testers", href: "/admin" },
  { label: "Requests", href: "/admin/requests", badge: "requestsOpen" as const },
];

export function AdminNav({ badges, children }: { badges: Badges; children: React.ReactNode }) {
  const pathname = usePathname();
  const isActive = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));
  const moreTotal = badges.dinnerChecksWaiting + badges.depositsWaiting + badges.requestsOpen;
  const onMore = pathname.startsWith("/admin/more");

  return (
    <div className="flex min-h-screen">
      <aside className="hidden md:flex md:flex-col w-[200px] shrink-0 border-r border-line bg-card sticky top-0 h-screen overflow-y-auto py-3 px-2">
        <div className="flex items-center gap-2 font-bold text-green px-2 pb-2">
          <Logo size={20} />
          ThaliLens admin
        </div>
        {GROUPS.map((group) => (
          <div key={group.label} className="flex flex-col gap-0.5">
            <div className="text-[11px] text-label font-bold tracking-[0.06em] uppercase px-2 mt-2 mb-1">
              {group.label}
            </div>
            {group.items.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={clsx(
                  "flex items-center justify-between gap-2 px-2 py-1.5 rounded-[8px] text-[13px]",
                  isActive(item.href) ? "bg-green-tint text-green font-semibold" : "text-ink-2"
                )}
              >
                <span>{item.label}</span>
                {item.badge && <Badge count={badges[item.badge]} />}
              </Link>
            ))}
          </div>
        ))}
      </aside>

      <div className="flex-1 min-w-0 pb-20 md:pb-0">{children}</div>

      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 bg-card border-t border-line grid grid-cols-4 pt-1.5 px-1"
        style={{ paddingBottom: "max(env(safe-area-inset-bottom), 10px)" }}
      >
        {MOBILE_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = isActive(tab.href) && !onMore;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={clsx(
                "flex flex-col items-center gap-0.5 py-1 relative text-[11px] min-h-[48px] justify-center",
                active ? "text-green font-semibold" : "text-ink-2"
              )}
            >
              {tab.badge && badges[tab.badge] > 0 && (
                <span className="absolute top-0 right-[calc(50%-18px)] bg-amber text-ink text-[10px] px-[5px] rounded-full leading-[14px]">
                  {badges[tab.badge]}
                </span>
              )}
              <Icon size={20} />
              {tab.label}
            </Link>
          );
        })}
        <Link
          href="/admin/more"
          className={clsx(
            "flex flex-col items-center gap-0.5 py-1 relative text-[11px] min-h-[48px] justify-center",
            onMore ? "text-green font-semibold" : "text-ink-2"
          )}
        >
          {moreTotal > 0 && (
            <span className="absolute top-0 right-[calc(50%-18px)] bg-amber text-ink text-[10px] px-[5px] rounded-full leading-[14px]">
              {moreTotal}
            </span>
          )}
          <MoreHorizontal size={20} />
          More
        </Link>
      </nav>
    </div>
  );
}

export { MORE_ITEMS };
export type { Badges };
