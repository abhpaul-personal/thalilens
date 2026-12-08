"use client";

import { useState } from "react";

export function CopyLinkButton({ link }: { link: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    await navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <button
      type="button"
      onClick={copy}
      className="rounded-full bg-green-tint text-green font-semibold text-[15px] py-3 w-full"
    >
      {copied ? "Copied" : "Copy link"}
    </button>
  );
}
