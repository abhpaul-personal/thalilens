"use client";

import { useState } from "react";
import { requestDataDeletionAction } from "@/app/today/actions";

export function DeleteMyDataButton() {
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");

  async function request() {
    setState("busy");
    await requestDataDeletionAction();
    setState("done");
  }

  if (state === "done") {
    return (
      <p className="text-[15px] text-green font-semibold">
        Request sent. Abhijit will delete your data and let you know on WhatsApp.
      </p>
    );
  }

  return (
    <button
      type="button"
      disabled={state === "busy"}
      onClick={request}
      className="rounded-full border-2 border-alert text-alert font-semibold text-[15px] px-5 py-3 disabled:opacity-50"
    >
      {state === "busy" ? "Sending..." : "Delete my data"}
    </button>
  );
}
