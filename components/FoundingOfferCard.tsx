"use client";

import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { Label } from "@/components/ui/Label";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { claimFoundingOfferAction, declineFoundingOfferAction } from "@/app/today/actions";
import { FOUNDING_DEPOSIT_RUPEES } from "@/lib/upi";

const OFFER_TEXT =
  "Thank you for testing ThaliLens this week. ThaliLens launches in 2027 at ₹1,199 a year. The first 500 members get ₹999 a year, locked for life. If you'd like a place, you can reserve it with ₹99. It counts towards your first year, and it is refunded in full whenever you ask, or automatically if the app isn't live by 30 June 2027. Completely optional.";

export function FoundingOfferCard({
  upiLink,
  upiIdText,
  status,
}: {
  upiLink: string | null;
  upiIdText: string | null;
  status: "offered" | "claimed" | "declined" | "confirmed" | "refund_requested" | "refunded";
}) {
  const [localStatus, setLocalStatus] = useState(status);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  async function claim() {
    setBusy(true);
    await claimFoundingOfferAction();
    setLocalStatus("claimed");
    setBusy(false);
  }

  async function decline() {
    setBusy(true);
    await declineFoundingOfferAction();
    setLocalStatus("declined");
    setBusy(false);
  }

  async function copyUpiId() {
    if (!upiIdText) return;
    await navigator.clipboard.writeText(upiIdText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  if (localStatus !== "offered") {
    return (
      <Card>
        <Label className="mb-2">Founding offer</Label>
        <p className="text-[15px] text-ink-2">
          {localStatus === "claimed" || localStatus === "confirmed"
            ? "Thanks — we've noted your reservation. We'll confirm once the payment arrives."
            : localStatus === "refund_requested" || localStatus === "refunded"
              ? "Your refund is being handled."
              : "No problem — thanks for testing ThaliLens."}
        </p>
      </Card>
    );
  }

  return (
    <Card>
      <Label className="mb-2">Founding offer</Label>
      <p className="text-[15px] text-ink mb-3">{OFFER_TEXT}</p>
      {upiLink ? (
        <a href={upiLink} className="block mb-2">
          <PrimaryButton type="button" className="w-full">
            Reserve with ₹{FOUNDING_DEPOSIT_RUPEES} by UPI
          </PrimaryButton>
        </a>
      ) : (
        <p className="text-[13px] text-alert mb-2">UPI isn&apos;t set up yet — tell Abhijit.</p>
      )}
      {upiIdText && (
        <div className="flex items-center justify-between gap-3 mb-3 bg-bg border border-line rounded-[12px] px-3 py-2">
          <span className="text-[14px] text-ink-2">
            UPI ID: <span className="font-semibold text-ink">{upiIdText}</span>, amount ₹
            {FOUNDING_DEPOSIT_RUPEES}
          </span>
          <button
            type="button"
            onClick={copyUpiId}
            className="rounded-full border-2 border-green text-green font-semibold text-[13px] px-3 py-1.5 shrink-0"
          >
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
      )}
      <div className="flex gap-3">
        <button
          type="button"
          disabled={busy}
          onClick={claim}
          className="flex-1 rounded-full bg-green text-white font-semibold text-[15px] py-3 disabled:opacity-50"
        >
          I&apos;ve paid
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={decline}
          className="flex-1 rounded-full border-2 border-green text-green font-semibold text-[15px] py-3 disabled:opacity-50"
        >
          Not for me
        </button>
      </div>
    </Card>
  );
}
