"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Chip } from "@/components/ui/Chip";
import { skipMealAction, unskipMealAction } from "@/app/today/actions";
import { SKIP_REASONS } from "@/lib/slots";

export function SkipMealButton({
  date,
  slot,
  skippedReason,
}: {
  date: string;
  slot: string;
  skippedReason: string | null;
}) {
  const router = useRouter();
  const [showReasons, setShowReasons] = useState(false);
  const [busy, setBusy] = useState(false);

  async function pickReason(reason: string) {
    setBusy(true);
    await skipMealAction(date, slot, reason);
    setBusy(false);
    setShowReasons(false);
    router.refresh();
  }

  async function undo() {
    setBusy(true);
    await unskipMealAction(date, slot);
    setBusy(false);
    router.refresh();
  }

  if (skippedReason) {
    return (
      <div className="flex items-center justify-between gap-2">
        <span className="text-[13px] text-ink-2">Skipped — {skippedReason}</span>
        <button
          type="button"
          disabled={busy}
          onClick={undo}
          className="text-[13px] text-green font-semibold underline disabled:opacity-50"
        >
          Undo
        </button>
      </div>
    );
  }

  if (showReasons) {
    return (
      <div className="flex flex-wrap gap-2">
        {SKIP_REASONS.map((reason) => (
          <Chip key={reason} type="button" disabled={busy} onClick={() => pickReason(reason)}>
            {reason}
          </Chip>
        ))}
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setShowReasons(true)}
      className="text-[13px] text-ink-2 font-semibold underline"
    >
      Skip
    </button>
  );
}
