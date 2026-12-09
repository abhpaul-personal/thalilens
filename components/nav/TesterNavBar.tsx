import Link from "next/link";
import { Home, Camera, Calendar, User } from "lucide-react";
import clsx from "@/lib/clsx";
import { Logo } from "@/components/ui/Logo";

export type TesterNavTab = "today" | "week" | "me";

// Wide screens (SPEC.md Navigation, Part A.6): a slim top bar, sticky so it
// never overlaps page content — place this before <Screen>.
export function TesterTopBar({ active, snapHref, weekBadge }: { active: TesterNavTab; snapHref: string; weekBadge: boolean }) {
  return (
    <nav className="hidden md:flex sticky top-0 bg-card border-b border-line items-center gap-[18px] px-5 py-2.5 text-[14px] z-20">
      <span className="flex items-center gap-2 font-bold text-green">
        <Logo size={22} />
        ThaliLens
      </span>
      <Link href="/today" className={active === "today" ? "text-green font-semibold" : "text-ink-2"}>
        Today
      </Link>
      <Link href="/report" className={clsx("relative", active === "week" ? "text-green font-semibold" : "text-ink-2")}>
        Week
        {weekBadge && <span className="absolute -top-1 -right-2 w-2 h-2 rounded-full bg-amber" />}
      </Link>
      <Link href="/about" className={active === "me" ? "text-green font-semibold" : "text-ink-2"}>
        Me
      </Link>
      <span className="flex-1" />
      <Link
        href={snapHref}
        className="bg-green text-white rounded-full px-[14px] py-1.5 text-[13px] font-semibold flex items-center gap-1"
      >
        <Camera size={15} />
        Snap a meal
      </Link>
    </nav>
  );
}

// Phone (under 768 px, Part A.1): a bottom bar with Snap raised in the
// middle — place this after </Screen>, which includes its own spacer so
// the fixed bar never covers the last bit of content.
export function TesterBottomBar({ active, snapHref, weekBadge }: { active: TesterNavTab; snapHref: string; weekBadge: boolean }) {
  return (
    <>
      <div className="h-[76px] md:h-0" />
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 bg-card border-t border-line grid grid-cols-4 items-end px-1 pt-1.5 z-20"
        style={{ paddingBottom: "max(env(safe-area-inset-bottom), 10px)" }}
      >
        <Link
          href="/today"
          className={clsx(
            "flex flex-col items-center gap-0.5 min-h-[48px] justify-center text-[11px]",
            active === "today" ? "text-green font-semibold" : "text-ink-2"
          )}
        >
          <Home size={22} />
          Today
        </Link>
        <Link
          href={snapHref}
          className="flex flex-col items-center gap-0.5 min-h-[48px] justify-center text-[11px] text-ink-2"
        >
          <span className="w-[56px] h-[56px] rounded-full bg-green text-white flex items-center justify-center -mt-[26px] border-4 border-card">
            <Camera size={26} />
          </span>
          Snap
        </Link>
        <Link
          href="/report"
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
          href="/about"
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
