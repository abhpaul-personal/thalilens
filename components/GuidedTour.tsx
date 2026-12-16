"use client";

import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/Card";

const CASE_STUDY_URL = process.env.NEXT_PUBLIC_CASE_STUDY_URL || "";

type TourStep = {
  step: number;
  match: (path: string) => boolean;
  text: string;
  // Omitted on step 1: the tester must actually tap Snap to move forward.
  next?: { label: string; href: string };
};

// Tour "1" has two path-dependent texts: the tap-Snap prompt on Today, and
// the estimate narration once the tester actually lands on Snap — no Next
// button on the first until they act for real. The same query param rides
// along on every tester-nav link (see TesterNavBar), so whichever real page
// they land on next still finds its matching step here.
const TOUR_STEPS: TourStep[] = [
  {
    step: 1,
    match: (p) => p === "/today",
    text: "Tap Snap and pick the sample thali.",
  },
  {
    step: 1,
    match: (p) => /^\/log\/[^/]+$/.test(p),
    text: "Here's the estimate: a range and how sure it is.",
    next: { label: "Next", href: "?tour=2" },
  },
  {
    step: 2,
    match: (p) => /^\/log\/[^/]+$/.test(p),
    text: "Not sure? It asks one question. Pick an answer.",
    next: { label: "Next", href: "/today?tour=3" },
  },
  {
    step: 3,
    match: (p) => p === "/today",
    text: "Meals come in rounds. Add 2 rotis with a chip.",
    next: { label: "Next", href: "/report?tour=4" },
  },
  {
    step: 4,
    match: (p) => p === "/report",
    text: "Open Week to see the days, then tap a day for its report.",
    next: { label: "Next", href: "?tour=5" },
  },
];

function Done({ onDone }: { onDone: () => void }) {
  return (
    <Card className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-32px)] max-w-[420px] bg-ink text-white border-none">
      <p className="text-[15px] mb-3">
        That&apos;s ThaliLens. {CASE_STUDY_URL ? "Read the case study to see how it was built." : "Thanks for trying it."}
      </p>
      <div className="flex items-center gap-4">
        {CASE_STUDY_URL && (
          <a href={CASE_STUDY_URL} target="_blank" rel="noopener noreferrer" className="text-[14px] font-semibold underline">
            Case study
          </a>
        )}
        <button type="button" onClick={onDone} className="text-[14px] font-semibold underline">
          Done
        </button>
      </div>
    </Card>
  );
}

export function GuidedTour({ pathname, tour }: { pathname: string; tour: string | null }) {
  const router = useRouter();

  if (!tour) return null;
  if (tour === "5") {
    return <Done onDone={() => router.replace(pathname)} />;
  }

  const stepNum = Number(tour);
  const step = TOUR_STEPS.find((s) => s.step === stepNum && s.match(pathname));
  if (!step) return null;

  return (
    <Card className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-32px)] max-w-[420px] bg-ink text-white border-none">
      <p className="text-[15px] mb-3">{step.text}</p>
      <div className="flex items-center gap-4">
        {step.next && (
          <button
            type="button"
            onClick={() => router.push(step.next!.href)}
            className="text-[14px] font-semibold underline"
          >
            {step.next.label}
          </button>
        )}
        <button
          type="button"
          onClick={() => router.replace(pathname)}
          className="text-[14px] font-semibold underline opacity-80"
        >
          Skip
        </button>
      </div>
    </Card>
  );
}
