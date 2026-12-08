"use client";

import { useState } from "react";
import { Card } from "@/components/ui/Card";

// SPEC.md section 1's exact required wording — do not reword.
const TIP_TEXT =
  "Tip: add ThaliLens to your home screen so it opens like an app. iPhone: Share, then Add to Home Screen. Android: menu, then Add to Home screen.";

export function HomeScreenTipCard() {
  const [dismissed, setDismissed] = useState(false);
  if (dismissed) return null;

  return (
    <Card className="bg-amber-tint border-none">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[15px] text-ink">{TIP_TEXT}</p>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Dismiss"
          className="text-[15px] text-ink-2 shrink-0"
        >
          ✕
        </button>
      </div>
    </Card>
  );
}
