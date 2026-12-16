"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { resetDemoAction } from "@/app/about/actions";

export function ResetDemoButton() {
  const router = useRouter();
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");

  async function handleClick() {
    setState("busy");
    await resetDemoAction();
    setState("done");
    router.push("/today");
    router.refresh();
  }

  return (
    <button
      type="button"
      disabled={state === "busy"}
      onClick={handleClick}
      className="rounded-full border-2 border-green text-green font-semibold text-[15px] px-5 py-3 disabled:opacity-50"
    >
      {state === "busy" ? "Resetting..." : "Reset demo"}
    </button>
  );
}
