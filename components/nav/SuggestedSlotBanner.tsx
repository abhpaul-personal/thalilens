"use client";

import { useState } from "react";
import Link from "next/link";
import { slotLabel } from "@/lib/slots";

export function SuggestedSlotBanner({
  currentSlot,
  currentLabel,
  usualSlugs,
  date,
}: {
  currentSlot: string;
  currentLabel: string;
  usualSlugs: string[];
  date: string;
}) {
  const [changing, setChanging] = useState(false);
  const otherSlugs = usualSlugs.filter((s) => s !== currentSlot);

  return (
    <div className="flex flex-col gap-2 -mt-1">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[13px] text-ink-2">Suggested from the time: {currentLabel}</p>
        {otherSlugs.length > 0 && (
          <button
            type="button"
            onClick={() => setChanging((v) => !v)}
            className="text-[13px] text-green font-semibold underline shrink-0"
          >
            Change meal
          </button>
        )}
      </div>
      {changing && (
        <div className="flex flex-wrap gap-2">
          {otherSlugs.map((slug) => (
            <Link
              key={slug}
              href={`/log/${slug}${date ? `?date=${date}` : ""}`}
              className="text-[13px] text-ink bg-card border border-line rounded-full px-3 py-1"
            >
              {slotLabel(slug)}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
