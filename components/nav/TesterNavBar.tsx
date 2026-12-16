"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Home, Camera, Calendar, User } from "lucide-react";
import clsx from "@/lib/clsx";
import { Logo } from "@/components/ui/Logo";

export type TesterNavTab = "today" | "week" | "me";

// Part 7: while a guided tour is active, every nav link carries the same
// `tour` value forward, so whichever page the tester actually lands on
// still picks up the right step in components/GuidedTour.tsx.
function withTour(href: string, tour: string | null): string {
  if (!tour) return href;
  const [path, query] = href.split("?");
  const params = new URLSearchParams(query);
  params.set("tour", tour);
  return `${path}?${params.toString()}`;
}

// Wide screens (SPEC.md Navigation, Part A.6): a slim top bar, sticky so it
// never overlaps page content — place this before <Screen>.
function TesterTopBarInner({ active, snapHref, weekBadge }: { active: TesterNavTab; snapHref: string; weekBadge: boolean }) {
  const tour = useSearchParams().get("tour");
  return (
    <nav className="hidden md:flex sticky top-0 bg-card border-b border-line items-center gap-[18px] px-5 py-2.5 text-[14px] z-20">
      <span className="flex items-center gap-2 font-bold text-green">
        <Logo size={22} />
        ThaliLens
      </span>
      <Link href={withTour("/today", tour)} className={active === "today" ? "text-green font-semibold" : "text-ink-2"}>
        Today
      </Link>
      <Link href={withTour("/report", tour)} className={clsx("relative", active === "week" ? "text-green font-semibold" : "text-ink-2")}>
        Week
        {weekBadge && <span className="absolute -top-1 -right-2 w-2 h-2 rounded-full bg-amber" />}
      </Link>
      <Link href={withTour("/about", tour)} className={active === "me" ? "text-green font-semibold" : "text-ink-2"}>
        Me
      </Link>
      <span className="flex-1" />
      <Link
        href={withTour(snapHref, tour)}
        className="bg-green text-white rounded-full px-[14px] py-1.5 text-[13px] font-semibold flex items-center gap-1"
      >
        <Camera size={15} />
        Snap a meal
      </Link>
    </nav>
  );
}

export function TesterTopBar(props: { active: TesterNavTab; snapHref: string; weekBadge: boolean }) {
  return (
    <Suspense fallback={null}>
      <TesterTopBarInner {...props} />
    </Suspense>
  );
}

// Phone (under 768 px, Part A.1): a bottom bar with Snap raised in the
// middle — place this after </Screen>, which includes its own spacer so
// the fixed bar never covers the last bit of content.
function TesterBottomBarInner({ active, snapHref, weekBadge }: { active: TesterNavTab; snapHref: string; weekBadge: boolean }) {
  const tour = useSearchParams().get("tour");
  return (
    <>
      <div className="h-[76px] md:h-0" />
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 bg-card border-t border-line grid grid-cols-4 items-end px-1 pt-1.5 z-20"
        style={{ paddingBottom: "max(env(safe-area-inset-bottom), 10px)" }}
      >
        <Link
          href={withTour("/today", tour)}
          className={clsx(
            "flex flex-col items-center gap-0.5 min-h-[48px] justify-center text-[11px]",
            active === "today" ? "text-green font-semibold" : "text-ink-2"
          )}
        >
          <Home size={22} />
          Today
        </Link>
        <Link
          href={withTour(snapHref, tour)}
          className="flex flex-col items-center gap-0.5 min-h-[48px] justify-center text-[11px] text-ink-2"
        >
          <span className="w-[56px] h-[56px] rounded-full bg-green text-white flex items-center justify-center -mt-[26px] border-4 border-card">
            <Camera size={26} />
          </span>
          Snap
        </Link>
        <Link
          href={withTour("/report", tour)}
          className={clsx(
            "relative flex flex-col items-center gap-0.5 min-h-[48px] justify-center text-[11px]",
            active === "week" ? "text-green font-semibold" : "text-ink-2"
          )}
        >
          {weekBadge && <span className="absolute top-0 right-[calc(50%-16px)] w-2 h-2 rounded-full bg-amber" />}
          <Calendar size={22} />
          Week
        </Link>
        <Link
          href={withTour("/about", tour)}
          className={clsx(
            "flex flex-col items-center gap-0.5 min-h-[48px] justify-center text-[11px]",
            active === "me" ? "text-green font-semibold" : "text-ink-2"
          )}
        >
          <User size={22} />
          Me
        </Link>
      </nav>
    </>
  );
}

export function TesterBottomBar(props: { active: TesterNavTab; snapHref: string; weekBadge: boolean }) {
  return (
    <Suspense fallback={null}>
      <TesterBottomBarInner {...props} />
    </Suspense>
  );
}

// Convenience wrapper for pages that just want both bars in the right
// place without juggling two imports: pass children, get top bar + content
// + bottom bar back in one tree.
export function TesterNavShell({
  active,
  snapHref,
  weekBadge,
  children,
}: {
  active: TesterNavTab;
  snapHref: string;
  weekBadge: boolean;
  children: React.ReactNode;
}) {
  return (
    <>
      <TesterTopBar active={active} snapHref={snapHref} weekBadge={weekBadge} />
      {children}
      <TesterBottomBar active={active} snapHref={snapHref} weekBadge={weekBadge} />
    </>
  );
}
