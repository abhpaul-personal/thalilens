"use client";

import { useState, useTransition } from "react";
import { updateSignupStatusAction } from "@/app/admin/actions";

const STATUSES = ["new", "contacted", "added", "declined"];

export function SignupStatusSelect({ id, status }: { id: string; status: string }) {
  const [value, setValue] = useState(status);
  const [isPending, startTransition] = useTransition();

  function handleChange(next: string) {
    setValue(next);
    startTransition(() => updateSignupStatusAction(id, next));
  }

  return (
    <select
      value={value}
      disabled={isPending}
      onChange={(e) => handleChange(e.target.value)}
      className="bg-bg border border-line rounded-[10px] px-2 py-1.5 text-[14px]"
    >
      {STATUSES.map((s) => (
        <option key={s} value={s}>
          {s}
        </option>
      ))}
    </select>
  );
}
