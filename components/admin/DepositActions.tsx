"use client";

import { useTransition } from "react";
import {
  confirmDepositReceivedAction,
  requestDepositRefundAction,
  markDepositRefundedAction,
} from "@/app/admin/actions";

export function DepositActions({ testerId, status }: { testerId: string; status: string }) {
  const [isPending, startTransition] = useTransition();

  return (
    <div className="mt-2 flex gap-2">
      {status === "claimed" && (
        <button
          type="button"
          disabled={isPending}
          onClick={() => startTransition(() => confirmDepositReceivedAction(testerId))}
          className="rounded-full bg-green text-white font-semibold text-[13px] px-3 py-1.5 disabled:opacity-50"
        >
          Confirm received
        </button>
      )}
      {(status === "claimed" || status === "confirmed") && (
        <button
          type="button"
          disabled={isPending}
          onClick={() => startTransition(() => requestDepositRefundAction(testerId))}
          className="rounded-full border-2 border-green text-green font-semibold text-[13px] px-3 py-1.5 disabled:opacity-50"
        >
          Mark refund requested
        </button>
      )}
      {status === "refund_requested" && (
        <button
          type="button"
          disabled={isPending}
          onClick={() => startTransition(() => markDepositRefundedAction(testerId))}
          className="rounded-full border-2 border-green text-green font-semibold text-[13px] px-3 py-1.5 disabled:opacity-50"
        >
          Mark refunded
        </button>
      )}
    </div>
  );
}
