"use client";

import { useState } from "react";
import { sendTestDigestAction } from "@/app/admin/actions";

export function TestDigestButton({ date }: { date: string }) {
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleClick() {
    setBusy(true);
    setStatus(null);
    const result = await sendTestDigestAction(date);
    setStatus(result.error ? `Failed: ${result.error}` : "Sent to DIGEST_TO.");
    setBusy(false);
  }

  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        disabled={busy}
        onClick={handleClick}
        className="rounded-full bg-green text-white font-semibold text-[14px] px-4 py-2 disabled:opacity-50"
      >
        {busy ? "Sending…" : "Send test digest now"}
      </button>
      {status && <span className="text-[13px] text-ink-2">{status}</span>}
    </div>
  );
}
