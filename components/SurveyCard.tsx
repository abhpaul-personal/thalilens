"use client";

import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { Label } from "@/components/ui/Label";
import { Chip } from "@/components/ui/Chip";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { SLOTS } from "@/lib/slots";
import { submitSurveyAction } from "@/app/today/actions";

type WouldPay = "Yes" | "Maybe" | "No";
type RefillEase = "Yes easy" | "Yes but fiddly" | "No";

export function SurveyCard({ alreadySubmitted }: { alreadySubmitted: boolean }) {
  const [usefulness, setUsefulness] = useState<number | null>(null);
  const [hardestSlot, setHardestSlot] = useState<string | null>(null);
  const [hardestSlotWhy, setHardestSlotWhy] = useState("");
  const [wouldPay, setWouldPay] = useState<WouldPay | null>(null);
  const [wouldPayWhy, setWouldPayWhy] = useState("");
  const [usedRefills, setUsedRefills] = useState<RefillEase | null>(null);
  const [changeFirst, setChangeFirst] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(alreadySubmitted);

  const canSubmit = Boolean(usefulness && hardestSlot && wouldPay && usedRefills);

  async function submit() {
    if (!usefulness || !hardestSlot || !wouldPay || !usedRefills || busy) return;
    setBusy(true);
    await submitSurveyAction({
      reportUsefulness: usefulness,
      hardestSlot,
      hardestSlotWhy,
      wouldPay,
      wouldPayWhy,
      usedRefills,
      changeFirst,
    });
    setDone(true);
    setBusy(false);
  }

  if (done) {
    return (
      <Card>
        <Label className="mb-2">Survey</Label>
        <p className="text-[15px] text-ink-2">Thanks for finishing the week and the survey!</p>
      </Card>
    );
  }

  return (
    <Card>
      <Label className="mb-3">Your 7 days are done — a last survey</Label>

      <p className="text-[15px] font-semibold mb-2">1. How useful was the daily report?</p>
      <div className="flex gap-2 mb-4">
        {[1, 2, 3, 4, 5].map((n) => (
          <Chip key={n} selected={usefulness === n} onClick={() => setUsefulness(n)}>
            {n}
          </Chip>
        ))}
      </div>

      <p className="text-[15px] font-semibold mb-2">2. Which meal was hardest to log, and why?</p>
      <div className="flex flex-wrap gap-2 mb-2">
        {SLOTS.map((s) => (
          <Chip key={s.slug} selected={hardestSlot === s.slug} onClick={() => setHardestSlot(s.slug)}>
            {s.label}
          </Chip>
        ))}
      </div>
      <textarea
        value={hardestSlotWhy}
        onChange={(e) => setHardestSlotWhy(e.target.value)}
        placeholder="Why?"
        rows={2}
        className="w-full bg-bg border border-line rounded-[12px] px-3 py-2 text-[15px] mb-4"
      />

      <p className="text-[15px] font-semibold mb-2">3. Would you pay ₹999 a year for ThaliLens?</p>
      <div className="flex gap-2 mb-2">
        {(["Yes", "Maybe", "No"] as WouldPay[]).map((v) => (
          <Chip key={v} selected={wouldPay === v} onClick={() => setWouldPay(v)}>
            {v}
          </Chip>
        ))}
      </div>
      <textarea
        value={wouldPayWhy}
        onChange={(e) => setWouldPayWhy(e.target.value)}
        placeholder="Why?"
        rows={2}
        className="w-full bg-bg border border-line rounded-[12px] px-3 py-2 text-[15px] mb-4"
      />

      <p className="text-[15px] font-semibold mb-2">4. Did you use refills? Were they easy?</p>
      <div className="flex flex-wrap gap-2 mb-4">
        {(["Yes easy", "Yes but fiddly", "No"] as RefillEase[]).map((v) => (
          <Chip key={v} selected={usedRefills === v} onClick={() => setUsedRefills(v)}>
            {v}
          </Chip>
        ))}
      </div>

      <p className="text-[15px] font-semibold mb-2">5. What should we change first?</p>
      <textarea
        value={changeFirst}
        onChange={(e) => setChangeFirst(e.target.value)}
        rows={2}
        className="w-full bg-bg border border-line rounded-[12px] px-3 py-2 text-[15px] mb-4"
      />

      <PrimaryButton type="button" disabled={!canSubmit || busy} onClick={submit} className="w-full">
        {busy ? "Sending..." : "Send"}
      </PrimaryButton>
    </Card>
  );
}
