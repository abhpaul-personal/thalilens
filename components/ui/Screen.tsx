"use client";

import { HTMLAttributes, Suspense, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import clsx from "@/lib/clsx";
import { GuidedTour } from "@/components/GuidedTour";

// Part 5 (laptop presentation): keyed on the route, plus a shared `how=1`
// override set when the Part 8 "How this works" section is open on either
// the estimate step or the meal-detail page.
const PANEL_TEXT: { match: (path: string) => boolean; text: string }[] = [
  {
    match: (p) => p === "/today",
    text: "One screen for the whole day. Meals, water and activity, with meals you don't usually have hidden.",
  },
  {
    match: (p) => /^\/log\/[^/]+$/.test(p),
    text: "Snap a plate, pick from the gallery, try a sample, or describe it. The meal is suggested from the time of day.",
  },
  {
    match: (p) => /^\/log\/[^/]+\/[^/]+$/.test(p),
    text: "Indian meals come in rounds. Add rotis or curd with a tap or by voice, without a second photo.",
  },
  {
    match: (p) => p === "/about",
    text: "Usual meals, targets and privacy, kept off Today on purpose.",
  },
  {
    match: (p) => p === "/report",
    text: "Totals against age-based targets, activity shown beside the target, and two or three tips. Never medical advice.",
  },
];

const HOW_THIS_WORKS_TEXT = "The AI only recognises food and amounts. Calories come from a food table, so the maths can be checked.";

function panelTextFor(pathname: string, how: boolean): string | null {
  if (how) return HOW_THIS_WORKS_TEXT;
  const entry = PANEL_TEXT.find((e) => e.match(pathname));
  return entry?.text ?? null;
}

function WhatYoureSeeing({ text }: { text: string }) {
  return (
    <div className="flex flex-col gap-2">
      <p className="text-[13px] font-bold uppercase tracking-[0.08em] text-label">What you&apos;re seeing</p>
      <p className="text-[15px] text-ink-2 leading-snug">{text}</p>
    </div>
  );
}

export function Screen(props: HTMLAttributes<HTMLDivElement>) {
  return (
    <Suspense fallback={<main className="min-h-screen bg-bg" />}>
      <ScreenInner {...props} />
    </Suspense>
  );
}

function ScreenInner({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [sheetOpen, setSheetOpen] = useState(false);
  const isAdminRoute = pathname.startsWith("/admin");
  const text = isAdminRoute ? null : panelTextFor(pathname, searchParams.get("how") === "1");

  const phone = (
    <div
      className={clsx(
        "w-full max-w-[480px] px-5 pt-[max(env(safe-area-inset-top),20px)] pb-[max(env(safe-area-inset-bottom),20px)] flex flex-col gap-4",
        className
      )}
      {...props}
    />
  );

  // Admin keeps the plain, un-framed layout — the phone-frame presentation
  // is for the tester-facing demo only.
  if (isAdminRoute) {
    return <main className="min-h-screen bg-bg flex justify-center">{phone}</main>;
  }

  return (
    <main className="min-h-screen bg-bg flex justify-center md:items-center md:py-10 md:gap-10">
      {text && (
        <button
          type="button"
          onClick={() => setSheetOpen(true)}
          className="md:hidden fixed top-3 right-3 z-20 text-[12px] font-semibold text-green underline bg-bg/90 px-2 py-1 rounded-full"
        >
          What am I seeing?
        </button>
      )}

      {sheetOpen && text && (
        <div className="md:hidden fixed inset-0 z-30 flex items-end justify-center bg-black/40" onClick={() => setSheetOpen(false)}>
          <div className="w-full max-w-[480px] bg-card rounded-t-[20px] p-5" onClick={(e) => e.stopPropagation()}>
            <WhatYoureSeeing text={text} />
            <button
              type="button"
              onClick={() => setSheetOpen(false)}
              className="mt-4 text-[14px] text-green font-semibold underline"
            >
              Close
            </button>
          </div>
        </div>
      )}

      <div className="hidden md:block md:shrink-0 md:w-[390px] md:h-[780px] md:rounded-[40px] md:border-8 md:border-ink md:overflow-y-auto md:bg-bg md:shadow-xl">
        {phone}
      </div>
      <div className="md:hidden">{phone}</div>

      {text && (
        <div className="hidden md:block md:w-[320px] md:shrink-0">
          <WhatYoureSeeing text={text} />
        </div>
      )}

      <GuidedTour pathname={pathname} tour={searchParams.get("tour")} />
    </main>
  );
}
