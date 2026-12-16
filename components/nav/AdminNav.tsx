"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutGrid, ClipboardCheck, BarChart3 } from "lucide-react";
import clsx from "@/lib/clsx";
import { Logo } from "@/components/ui/Logo";
import { ADMIN_NAV_ITEMS } from "@/lib/adminNavItems";

const ICONS = [LayoutGrid, ClipboardCheck, BarChart3];

export function AdminNav({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isActive = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));

  return (
    <div className="flex min-h-screen">
      <aside className="hidden md:flex md:flex-col w-[200px] shrink-0 border-r border-line bg-card sticky top-0 h-screen overflow-y-auto py-3 px-2">
        <div className="flex items-center gap-2 font-bold text-green px-2 pb-2">
          <Logo size={20} />
          ThaliLens admin
        </div>
        {ADMIN_NAV_ITEMS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={clsx(
              "flex items-center gap-2 px-2 py-1.5 rounded-[8px] text-[13px]",
              isActive(item.href) ? "bg-green-tint text-green font-semibold" : "text-ink-2"
            )}
          >
            {item.label}
          </Link>
        ))}
      </aside>

      <div className="flex-1 min-w-0 pb-20 md:pb-0">{children}</div>

      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 bg-card border-t border-line grid grid-cols-3 pt-1.5 px-1"
        style={{ paddingBottom: "max(env(safe-area-inset-bottom), 10px)" }}
      >
        {ADMIN_NAV_ITEMS.map((item, i) => {
          const Icon = ICONS[i];
          return (
            <Link
              key={item.href}
              href={item.href}
              className={clsx(
                "flex flex-col items-center gap-0.5 py-1 text-[11px] min-h-[48px] justify-center",
                isActive(item.href) ? "text-green font-semibold" : "text-ink-2"
              )}
            >
              <Icon size={20} />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
