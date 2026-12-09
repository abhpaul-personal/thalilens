"use client";

import { useState } from "react";
import { Chip } from "@/components/ui/Chip";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { submitSetup } from "./actions";
import { SLOTS } from "@/lib/slots";

const AGE_BANDS = ["18 to 30", "30 to 40", "40 to 50", "50 to 60", "60+"];
const SEXES = [
  { value: "woman", label: "Woman" },
  { value: "man", label: "Man" },
  { value: "prefer not to say", label: "Prefer not to say" },
];
const GOALS = ["Eat better", "Lose a little", "Build strength"];
const FOCUS_AREAS = ["More protein", "Less sugar", "Less salt", "More fibre"];

export function SetupForm({
  initialFirstName,
  initialAgeBand,
  initialUsualSlots,
}: {
  initialFirstName: string;
  initialAgeBand: string | null;
  initialUsualSlots?: string[] | null;
}) {
  const [firstName, setFirstName] = useState(initialFirstName);
  const [ageBand, setAgeBand] = useState<string | null>(initialAgeBand);
  const [editingAgeBand, setEditingAgeBand] = useState(!initialAgeBand);
  const [sex, setSex] = useState<string | null>(null);
  const [goal, setGoal] = useState<string | null>(null);
  const [focusAreas, setFocusAreas] = useState<string[]>([]);
  const [usualSlots, setUsualSlots] = useState<string[]>(
    initialUsualSlots && initialUsualSlots.length > 0 ? initialUsualSlots : SLOTS.map((s) => s.slug)
  );

  const toggleUsualSlot = (slug: string) => {
    setUsualSlots((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]
    );
  };

  const toggleFocus = (area: string) => {
    setFocusAreas((prev) =>
      prev.includes(area) ? prev.filter((a) => a !== area) : [...prev, area]
    );
  };

  const canSubmit = ageBand && sex && goal;

  return (
    <form action={submitSetup} className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h2 className="text-[17px] font-semibold">Your name</h2>
        <input
          name="firstName"
          value={firstName}
          onChange={(e) => setFirstName(e.target.value)}
          className="bg-card border border-line rounded-[20px] px-4 py-3 text-[17px]"
          required
        />
      </div>

      <div className="flex flex-col gap-2">
        <h2 className="text-[17px] font-semibold">Your age</h2>
        {!editingAgeBand && ageBand ? (
          <p className="text-[15px] text-ink">
            Age band: {ageBand}{" "}
            <button
              type="button"
              onClick={() => setEditingAgeBand(true)}
              className="text-green font-semibold underline"
            >
              Change
            </button>
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {AGE_BANDS.map((band) => (
              <Chip
                key={band}
                type="button"
                selected={ageBand === band}
                onClick={() => setAgeBand(band)}
              >
                {band}
              </Chip>
            ))}
          </div>
        )}
        <input type="hidden" name="ageBand" value={ageBand ?? ""} />
      </div>

      <div className="flex flex-col gap-2">
        <h2 className="text-[17px] font-semibold">Sex</h2>
        <div className="flex flex-wrap gap-2">
          {SEXES.map((s) => (
            <Chip
              key={s.value}
              type="button"
              selected={sex === s.value}
              onClick={() => setSex(s.value)}
            >
              {s.label}
            </Chip>
          ))}
        </div>
        <input type="hidden" name="sex" value={sex ?? ""} />
      </div>

      <div className="flex flex-col gap-2">
        <h2 className="text-[17px] font-semibold">Weight in kg</h2>
        <input
          name="weightKg"
          type="number"
          inputMode="decimal"
          placeholder="Optional"
          className="bg-card border border-line rounded-[20px] px-4 py-3 text-[17px]"
        />
        <p className="text-[13px] text-ink-2">
          Helps estimate activity calories. You can skip this.
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <h2 className="text-[17px] font-semibold">Your goal</h2>
        <div className="flex flex-wrap gap-2">
          {GOALS.map((g) => (
            <Chip key={g} type="button" selected={goal === g} onClick={() => setGoal(g)}>
              {g}
            </Chip>
          ))}
        </div>
        <input type="hidden" name="goal" value={goal ?? ""} />
      </div>

      <div className="flex flex-col gap-2">
        <h2 className="text-[17px] font-semibold">Focus areas</h2>
        <div className="flex flex-wrap gap-2">
          {FOCUS_AREAS.map((area) => (
            <Chip
              key={area}
              type="button"
              selected={focusAreas.includes(area)}
              onClick={() => toggleFocus(area)}
            >
              {area}
            </Chip>
          ))}
        </div>
        {focusAreas.map((area) => (
          <input key={area} type="hidden" name="focusAreas" value={area} />
        ))}
        <p className="text-[13px] text-ink-2">
          Focus areas guide your tips. ThaliLens does not diagnose or treat any
          condition.
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <h2 className="text-[17px] font-semibold">My usual meals</h2>
        <p className="text-[13px] text-ink-2">
          Which of these do you normally have? We&apos;ll hide the rest from Today by default.
        </p>
        <div className="flex flex-wrap gap-2">
          {SLOTS.map((s) => (
            <Chip
              key={s.slug}
              type="button"
              selected={usualSlots.includes(s.slug)}
              onClick={() => toggleUsualSlot(s.slug)}
            >
              {s.label}
            </Chip>
          ))}
        </div>
        {usualSlots.map((slug) => (
          <input key={slug} type="hidden" name="usualSlots" value={slug} />
        ))}
      </div>

      <PrimaryButton disabled={!canSubmit} className="mt-2">
        Continue
      </PrimaryButton>
    </form>
  );
}
