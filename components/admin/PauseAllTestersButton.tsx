"use client";

import { useState } from "react";
import { pauseAllTestersAction } from "@/app/admin/actions";

export function PauseAllTestersButton() {
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  async function handleClick() {
    setBusy(true);
    setStatus(null);
    const { pausedCount } = await pauseAllTestersAction();
    setStatus(pausedCount > 0 ? `Paused ${pausedCount} tester${pausedCount === 1 ? "" : "s"}.` : "Already all paused.");
    setBusy(false);
  }

  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        disabled={busy}
        onClick={handleClick}
        className="rounded-full bg-alert text-white font-semibold text-[13px] px-4 py-2 disabled:opacity-50"
      >
        {busy ? "Pausing…" : "Pause all testers"}
      </button>
      {status && <span className="text-[13px] text-ink-2">{status}</span>}
    </div>
  );
}
