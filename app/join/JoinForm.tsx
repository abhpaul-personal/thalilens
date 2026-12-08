"use client";

import { useState, useTransition } from "react";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { joinAction } from "./actions";

export function JoinForm() {
  const [firstName, setFirstName] = useState("");
  const [ageBand, setAgeBand] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!firstName.trim()) return;
    setError(null);
    const formData = new FormData();
    formData.set("firstName", firstName.trim());
    formData.set("ageBand", ageBand.trim());
    startTransition(async () => {
      const result = await joinAction(formData);
      if (result?.error) setError(result.error);
      // On success the action itself redirects, so there's no success case here.
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <label className="text-[15px] font-semibold">First name</label>
        <input
          value={firstName}
          onChange={(e) => setFirstName(e.target.value)}
          required
          className="bg-card border border-line rounded-[16px] px-4 py-3 text-[15px]"
        />
      </div>
      <div className="flex flex-col gap-1">
        <label className="text-[15px] font-semibold">Age band (optional)</label>
        <input
          value={ageBand}
          onChange={(e) => setAgeBand(e.target.value)}
          placeholder="e.g. 30 to 40"
          className="bg-card border border-line rounded-[16px] px-4 py-3 text-[15px]"
        />
      </div>
      <PrimaryButton type="submit" disabled={isPending || !firstName.trim()}>
        {isPending ? "Joining…" : "Join ThaliLens Alpha"}
      </PrimaryButton>
      {error && <p className="text-[14px] text-alert">{error}</p>}
    </form>
  );
}
