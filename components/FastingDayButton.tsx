"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { markFastingDayAction } from "@/app/today/actions";

export function FastingDayButton({ isFasting }: { isFasting: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  if (isFasting) {
    return <span className="text-[13px] text-amber font-semibold">Fasting day noted</span>;
  }

  async function mark() {
    setBusy(true);
    await markFastingDayAction();
    setBusy(false);
    router.refresh();
  }

  return (
    <button
      type="button"
      disabled={busy}
      onClick={mark}
      className="rounded-full border-2 border-amber text-amber font-semibold text-[13px] px-3 py-1.5 disabled:opacity-50"
    >
      {busy ? "Marking..." : "Fasting today"}
    </button>
  );
}
