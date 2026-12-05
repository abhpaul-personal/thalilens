"use client";

import { useState } from "react";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { agreeToConsent } from "./actions";

export function ConsentForm() {
  const [agreed, setAgreed] = useState(false);

  return (
    <form action={agreeToConsent} className="flex flex-col gap-4">
      <label className="flex items-start gap-3 text-[15px] text-ink">
        <input
          type="checkbox"
          checked={agreed}
          onChange={(e) => setAgreed(e.target.checked)}
          className="mt-1 h-5 w-5 accent-[var(--green)]"
        />
        <span>I am 18 or older and I agree</span>
      </label>
      <PrimaryButton disabled={!agreed}>Start</PrimaryButton>
    </form>
  );
}
