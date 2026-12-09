"use client";

import { useState } from "react";
import { Chip } from "@/components/ui/Chip";
import { updateUsualSlotsAction } from "@/app/today/actions";
import { SLOTS } from "@/lib/slots";

export function UsualMealsCard({ initialUsualSlots }: { initialUsualSlots: string[] }) {
  const [slots, setSlots] = useState<string[]>(initialUsualSlots);
  const [saved, setSaved] = useState(true);
  const [busy, setBusy] = useState(false);

  function toggle(slug: string) {
    setSlots((prev) => (prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]));
    setSaved(false);
  }

  async function save() {
    setBusy(true);
    await updateUsualSlotsAction(slots);
    setBusy(false);
    setSaved(true);
  }

  return (
    <div className="flex flex-col gap-2">
      <p className="text-[13px] text-ink-2">
        Which meals do you normally have? The rest are hidden from Today by default.
      </p>
      <div className="flex flex-wrap gap-2">
        {SLOTS.map((s) => (
          <Chip key={s.slug} type="button" selected={slots.includes(s.slug)} onClick={() => toggle(s.slug)}>
            {s.label}
          </Chip>
        ))}
      </div>
      {!saved && (
        <button
          type="button"
          disabled={busy || slots.length === 0}
          onClick={save}
          className="rounded-full bg-green text-white font-semibold text-[14px] px-4 py-2 self-start disabled:opacity-50"
        >
          {busy ? "Saving..." : "Save"}
        </button>
      )}
    </div>
  );
}
