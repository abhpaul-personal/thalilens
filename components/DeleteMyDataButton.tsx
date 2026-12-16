"use client";

import { useState } from "react";
import { deleteMyDemoDataAction } from "@/app/about/actions";

export function DeleteMyDataButton() {
  const [busy, setBusy] = useState(false);

  async function handleClick() {
    setBusy(true);
    await deleteMyDemoDataAction();
  }

  return (
    <button
      type="button"
      disabled={busy}
      onClick={handleClick}
      className="rounded-full border-2 border-alert text-alert font-semibold text-[15px] px-5 py-3 disabled:opacity-50"
    >
      {busy ? "Deleting..." : "Delete my demo data"}
    </button>
  );
}
