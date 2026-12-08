"use client";

import { useTransition } from "react";
import { acknowledgeDataDeletionRequestAction } from "@/app/admin/actions";

export function AcknowledgeDeletionButton({ testerId }: { testerId: string }) {
  const [isPending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={isPending}
      onClick={() => startTransition(() => acknowledgeDataDeletionRequestAction(testerId))}
      className="rounded-full border-2 border-green text-green font-semibold text-[13px] px-3 py-1.5 disabled:opacity-50"
    >
      Dismiss
    </button>
  );
}
