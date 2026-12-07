"use client";

import { useState } from "react";
import type { DailyReport } from "@/lib/report";
import { reportToPlainText } from "@/lib/report";

export function ShareButton({
  testerFirstName,
  report,
}: {
  testerFirstName: string;
  report: DailyReport;
}) {
  const [copied, setCopied] = useState(false);

  async function handleShare() {
    const text = reportToPlainText({ firstName: testerFirstName }, report);
    if (navigator.share) {
      try {
        await navigator.share({ text });
        return;
      } catch {
        // Fall through to clipboard if the user cancels or share isn't wired up.
      }
    }
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <button
      type="button"
      onClick={handleShare}
      className="rounded-full border-2 border-green text-green font-semibold py-3"
    >
      {copied ? "Copied — paste it anywhere" : "Share"}
    </button>
  );
}
