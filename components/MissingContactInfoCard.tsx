"use client";

import { useState, useTransition } from "react";
import { Card } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { saveMissingContactInfoAction } from "@/app/today/actions";

const AGE_BANDS = ["18 to 30", "30 to 40", "40 to 50", "50 to 60", "60+"];

export function MissingContactInfoCard({
  needsWhatsapp,
  needsAgeBand,
}: {
  needsWhatsapp: boolean;
  needsAgeBand: boolean;
}) {
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [ageBand, setAgeBand] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [isPending, startTransition] = useTransition();

  if (saved) return null;

  const whatsappValid = !needsWhatsapp || /^[6-9]\d{9}$/.test(whatsappNumber.trim());
  const canSave = (!needsWhatsapp || whatsappValid) && (!needsAgeBand || ageBand);

  function handleSave() {
    if (!canSave) return;
    setError(null);
    startTransition(async () => {
      const result = await saveMissingContactInfoAction(whatsappNumber, ageBand ?? "");
      if (result?.error) setError(result.error);
      else setSaved(true);
    });
  }

  return (
    <Card className="bg-amber-tint border-none">
      <div className="flex flex-col gap-3">
        <p className="text-[15px] font-semibold text-ink">
          Please add your WhatsApp number so Abhijit can help if anything goes wrong
        </p>
        {needsWhatsapp && (
          <div className="flex flex-col gap-1">
            <input
              value={whatsappNumber}
              onChange={(e) => setWhatsappNumber(e.target.value.replace(/\D/g, "").slice(0, 10))}
              inputMode="numeric"
              placeholder="10-digit WhatsApp number"
              className="bg-card border border-line rounded-[16px] px-4 py-3 text-[15px]"
            />
            {whatsappNumber.length > 0 && !whatsappValid && (
              <p className="text-[13px] text-alert">Enter a valid 10-digit Indian mobile number.</p>
            )}
          </div>
        )}
        {needsAgeBand && (
          <div className="flex flex-col gap-2">
            <p className="text-[14px] text-ink-2">Age band</p>
            <div className="flex flex-wrap gap-2">
              {AGE_BANDS.map((band) => (
                <Chip key={band} selected={ageBand === band} onClick={() => setAgeBand(band)}>
                  {band}
                </Chip>
              ))}
            </div>
          </div>
        )}
        <PrimaryButton type="button" onClick={handleSave} disabled={isPending || !canSave}>
          {isPending ? "Saving…" : "Save"}
        </PrimaryButton>
        {error && <p className="text-[13px] text-alert">{error}</p>}
      </div>
    </Card>
  );
}
