"use client";

import { useState, useTransition } from "react";
import {
  pauseTesterAction,
  resumeTesterAction,
  deleteTesterAction,
} from "@/app/admin/actions";

export function TesterDangerActions({
  testerId,
  code,
  firstName,
  status,
}: {
  testerId: string;
  code: string;
  firstName: string;
  status: string;
}) {
  const [isPending, startTransition] = useTransition();
  const [confirming, setConfirming] = useState(false);
  const [typedCode, setTypedCode] = useState("");
  const [error, setError] = useState<string | null>(null);

  const isPaused = status === "paused";

  const handlePauseToggle = () => {
    startTransition(async () => {
      if (isPaused) {
        await resumeTesterAction(testerId);
      } else {
        await pauseTesterAction(testerId);
      }
    });
  };

  const handleDelete = () => {
    startTransition(async () => {
      const result = await deleteTesterAction(testerId, typedCode);
      if (result?.error) {
        setError(result.error);
      }
    });
  };

  return (
    <div className="flex flex-col gap-2 border-l border-line pl-4">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={handlePauseToggle}
          disabled={isPending}
          className="rounded-full border-[1.5px] border-green text-green text-[13px] font-semibold px-3 py-1.5 disabled:opacity-50"
        >
          {isPaused ? "Resume" : "Pause"}
        </button>
        {!confirming && (
          <button
            type="button"
            onClick={() => setConfirming(true)}
            className="rounded-full border-[1.5px] border-alert text-alert text-[13px] font-semibold px-3 py-1.5"
          >
            Delete
          </button>
        )}
      </div>

      {confirming && (
        <div className="flex flex-col gap-2 bg-bg border border-line rounded-[16px] p-3 max-w-xs">
          <p className="text-[13px] text-ink">
            This permanently deletes <strong>{code}</strong> ({firstName}) and
            all their data — consent, meals, refills, water, activity, day
            status, dinner checks, deposits, survey answers and events. This
            cannot be undone.
          </p>
          <label className="text-[13px] text-ink-2">
            Type <strong>{code}</strong> to confirm
          </label>
          <input
            value={typedCode}
            onChange={(e) => {
              setTypedCode(e.target.value);
              setError(null);
            }}
            className="bg-card border border-line rounded-[10px] px-2 py-1.5 text-[14px]"
            autoFocus
          />
          {error && <p className="text-[13px] text-alert">{error}</p>}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDelete}
              disabled={isPending || typedCode !== code}
              className="rounded-full bg-alert text-white text-[13px] font-semibold px-3 py-1.5 disabled:opacity-50"
            >
              {isPending ? "Deleting…" : "Delete permanently"}
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirming(false);
                setTypedCode("");
                setError(null);
              }}
              className="text-[13px] text-ink-2 underline"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
