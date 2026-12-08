"use client";

import { useState } from "react";
import { seedDemoTestersAction } from "@/app/admin/actions";

export function SeedDemoTestersButton() {
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  async function handleClick() {
    setBusy(true);
    setStatus(null);
    const result = await seedDemoTestersAction();
    setStatus(result.error ? result.error : "Seeded DEMO1 (Priya) and DEMO2 (Rahul).");
    setBusy(false);
  }

  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        disabled={busy}
        onClick={handleClick}
        className="rounded-full border-2 border-green text-green font-semibold text-[13px] px-4 py-2 disabled:opacity-50"
      >
        {busy ? "Seeding…" : "Seed 2 demo testers"}
      </button>
      {status && <span className="text-[13px] text-ink-2">{status}</span>}
    </div>
  );
}
