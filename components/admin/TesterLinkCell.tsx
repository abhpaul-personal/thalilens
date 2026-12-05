"use client";

import { useState, useTransition } from "react";
import { resetTokenAction } from "@/app/admin/actions";

export function TesterLinkCell({
  testerId,
  initialToken,
}: {
  testerId: string;
  initialToken: string;
}) {
  const [token, setToken] = useState(initialToken);
  const [copied, setCopied] = useState(false);
  const [justReset, setJustReset] = useState(false);
  const [isPending, startTransition] = useTransition();

  const linkFor = (t: string) => `${window.location.origin}/t/${t}`;

  const handleCopy = async () => {
    await navigator.clipboard.writeText(linkFor(token));
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const handleReset = () => {
    const confirmed = window.confirm(
      "This creates a new link for this tester. The old link will stop working. Continue?"
    );
    if (!confirmed) return;

    startTransition(async () => {
      const updated = await resetTokenAction(testerId);
      if (updated) {
        setToken(updated.token);
        setJustReset(true);
        setCopied(false);
      }
    });
  };

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={handleCopy}
          className="rounded-full bg-green-tint text-green font-semibold text-[13px] px-3 py-1.5"
        >
          {copied ? "Copied" : "Copy link"}
        </button>
        <button
          type="button"
          onClick={handleReset}
          disabled={isPending}
          className="text-[13px] text-ink-2 underline disabled:opacity-50"
        >
          {isPending ? "Resetting…" : "Reset link"}
        </button>
      </div>
      {justReset && (
        <p className="text-[13px] text-green">
          New link created, the old one no longer works.
        </p>
      )}
    </div>
  );
}
