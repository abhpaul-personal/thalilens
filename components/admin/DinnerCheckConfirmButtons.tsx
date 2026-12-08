"use client";

import { useState, useTransition } from "react";
import { confirmDinnerCheckAction } from "@/app/admin/actions";
import clsx from "@/lib/clsx";

export function DinnerCheckConfirmButtons({
  id,
  insideRange,
}: {
  id: string;
  insideRange: boolean | null;
}) {
  const [value, setValue] = useState(insideRange);
  const [isPending, startTransition] = useTransition();

  function confirm(next: boolean) {
    setValue(next);
    startTransition(() => confirmDinnerCheckAction(id, next));
  }

  return (
    <div className="flex items-center gap-2">
      <span className="text-[12px] text-label uppercase font-bold">Inside range?</span>
      <button
        type="button"
        disabled={isPending}
        onClick={() => confirm(true)}
        className={clsx(
          "rounded-full border-2 border-green text-[13px] font-semibold px-3 py-1 disabled:opacity-50",
          value === true ? "bg-green text-white" : "text-green"
        )}
      >
        Yes
      </button>
      <button
        type="button"
        disabled={isPending}
        onClick={() => confirm(false)}
        className={clsx(
          "rounded-full border-2 border-alert text-[13px] font-semibold px-3 py-1 disabled:opacity-50",
          value === false ? "bg-alert text-white" : "text-alert"
        )}
      >
        No
      </button>
    </div>
  );
}
