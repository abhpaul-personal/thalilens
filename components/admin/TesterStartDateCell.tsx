"use client";

import { useState, useTransition } from "react";
import { setTesterStartDateAction } from "@/app/admin/actions";

export function TesterStartDateCell({
  testerId,
  initialStartDate,
}: {
  testerId: string;
  initialStartDate: string | null;
}) {
  const [startDate, setStartDate] = useState(initialStartDate ?? "");
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleChange(value: string) {
    setStartDate(value);
    setError(null);
    startTransition(async () => {
      const result = await setTesterStartDateAction(testerId, value);
      if (result?.error) setError(result.error);
    });
  }

  return (
    <div className="flex flex-col gap-1">
      <input
        type="date"
        value={startDate}
        disabled={isPending}
        onChange={(e) => handleChange(e.target.value)}
        className="bg-bg border border-line rounded-[10px] px-2 py-1 text-[13px]"
      />
      {error && <p className="text-[12px] text-alert">{error}</p>}
    </div>
  );
}
