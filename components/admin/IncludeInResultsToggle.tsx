"use client";

import { useState, useTransition } from "react";
import { setTesterIncludeInResultsAction } from "@/app/admin/actions";

export function IncludeInResultsToggle({
  testerId,
  initialInclude,
}: {
  testerId: string;
  initialInclude: boolean;
}) {
  const [include, setInclude] = useState(initialInclude);
  const [isPending, startTransition] = useTransition();

  function toggle() {
    const next = !include;
    setInclude(next);
    startTransition(() => setTesterIncludeInResultsAction(testerId, next));
  }

  return (
    <button
      type="button"
      disabled={isPending}
      onClick={toggle}
      className={
        include
          ? "rounded-full bg-green text-white font-semibold text-[12px] px-3 py-1 disabled:opacity-50"
          : "rounded-full border-2 border-line text-ink-2 font-semibold text-[12px] px-3 py-1 disabled:opacity-50"
      }
    >
      {include ? "Included" : "Excluded"}
    </button>
  );
}
