"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { finishDayAction } from "@/app/today/actions";

export function FinishDayButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function handleClick() {
    setBusy(true);
    await finishDayAction();
    router.push("/report");
  }

  return (
    <button
      type="button"
      disabled={busy}
      onClick={handleClick}
      className="text-[13px] text-green font-semibold underline disabled:opacity-50"
    >
      Finish my day
    </button>
  );
}
