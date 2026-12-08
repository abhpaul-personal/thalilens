"use client";

import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { Label } from "@/components/ui/Label";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { submitDinnerCheckAction } from "@/app/today/actions";
import type { DinnerCounts } from "@/lib/dinner";

const FIELDS: { key: keyof DinnerCounts; label: string }[] = [
  { key: "roti", label: "Rotis" },
  { key: "katoriDal", label: "Katoris of dal" },
  { key: "katoriSabzi", label: "Katoris of sabzi" },
  { key: "katoriRice", label: "Katoris of rice" },
  { key: "spoonGheeOrOil", label: "Spoons of ghee or oil" },
];

export function DinnerCheckCard() {
  const [counts, setCounts] = useState<DinnerCounts>({
    roti: 0,
    katoriDal: 0,
    katoriSabzi: 0,
    katoriRice: 0,
    spoonGheeOrOil: 0,
  });
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function submit() {
    setBusy(true);
    await submitDinnerCheckAction(counts, text);
    setDone(true);
    setBusy(false);
  }

  if (done) {
    return (
      <Card className="bg-amber-tint border-none">
        <p className="text-[15px] text-ink">Thanks — that helps us check the estimate.</p>
      </Card>
    );
  }

  return (
    <Card className="bg-amber-tint border-none">
      <Label className="mb-2">Quick check</Label>
      <p className="text-[17px] font-bold mb-3">What exactly did you have at dinner?</p>
      <div className="flex flex-col gap-2 mb-3">
        {FIELDS.map((f) => (
          <div key={f.key} className="flex items-center justify-between gap-3">
            <label className="text-[15px] text-ink">{f.label}</label>
            <input
              type="number"
              min={0}
              step="0.5"
              inputMode="decimal"
              value={counts[f.key]}
              onChange={(e) =>
                setCounts((prev) => ({ ...prev, [f.key]: Number(e.target.value) || 0 }))
              }
              className="w-20 bg-card border border-line rounded-[12px] px-3 py-2 text-[15px] text-right"
            />
          </div>
        ))}
      </div>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Anything else about dinner (optional)"
        rows={2}
        className="w-full bg-card border border-line rounded-[12px] px-3 py-2 text-[15px] mb-3"
      />
      <PrimaryButton type="button" disabled={busy} onClick={submit} className="w-full">
        {busy ? "Saving..." : "Save"}
      </PrimaryButton>
    </Card>
  );
}
