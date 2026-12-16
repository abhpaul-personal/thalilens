"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";
import type { ResolvedItem } from "@/lib/nutrition";

// Part 8: an expandable section on the estimate and meal page. Opening it
// also flips the shared `how=1` query param, which components/ui/Screen.tsx
// picks up to swap the laptop side panel to the "How this works" text.
export function HowThisWorks({
  breakdown,
  confidence,
  confidenceReasons,
  question,
  answer,
}: {
  breakdown: ResolvedItem[] | null;
  confidence: number;
  confidenceReasons: string[] | null;
  question: { text: string } | null;
  answer?: string | null;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const open = searchParams.get("how") === "1";

  function toggle() {
    const params = new URLSearchParams(searchParams.toString());
    if (open) {
      params.delete("how");
    } else {
      params.set("how", "1");
    }
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }

  return (
    <details
      open={open}
      onToggle={(e) => {
        const isOpen = (e.target as HTMLDetailsElement).open;
        if (isOpen !== open) toggle();
      }}
      className="rounded-[20px] border border-line bg-card p-4"
    >
      <summary className="text-[15px] font-semibold cursor-pointer">How this works</summary>
      <div className="flex flex-col gap-3 mt-3 text-[14px]">
        {breakdown && breakdown.length > 0 && (
          <div className="flex flex-col gap-1">
            {breakdown.map((b, i) => (
              <div key={i} className="flex justify-between text-ink-2">
                <span>
                  {b.name} ({Math.round(b.gramsBest)} g)
                </span>
                <span className="text-right">
                  {b.kcalBest} kcal · {b.unverified ? "unverified" : b.foodId ?? "food table"}
                </span>
              </div>
            ))}
          </div>
        )}
        <div>
          <p className="font-semibold">{Math.round(confidence * 100)}% sure</p>
          {confidenceReasons && confidenceReasons.length > 0 && (
            <ul className="list-disc pl-5 text-ink-2">
              {confidenceReasons.map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
          )}
        </div>
        {question && (
          <div>
            <p className="font-semibold">Question asked</p>
            <p className="text-ink-2">
              {question.text}
              {answer ? ` — answered "${answer}"` : ""}
            </p>
          </div>
        )}
      </div>
    </details>
  );
}
