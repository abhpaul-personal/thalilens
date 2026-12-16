"use client";

import { useRef, useState } from "react";
import { Chip } from "@/components/ui/Chip";
import { submitSetup } from "./actions";

const AGE_BANDS = ["18 to 30", "30 to 40", "40 to 50", "50 to 60", "60+"];
const GOALS = ["Eat better", "Lose a little", "Build strength"];

// Part 4.1: two taps, no typing. Picking an age band reveals the goal
// chips; picking a goal submits straight away.
export function SetupForm() {
  const [ageBand, setAgeBand] = useState<string | null>(null);
  const [goal, setGoal] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const pickGoal = (g: string) => {
    setGoal(g);
    requestAnimationFrame(() => formRef.current?.requestSubmit());
  };

  return (
    <form ref={formRef} action={submitSetup} className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h2 className="text-[17px] font-semibold">Your age</h2>
        <div className="flex flex-wrap gap-2">
          {AGE_BANDS.map((band) => (
            <Chip key={band} type="button" selected={ageBand === band} onClick={() => setAgeBand(band)}>
              {band}
            </Chip>
          ))}
        </div>
        <input type="hidden" name="ageBand" value={ageBand ?? ""} />
      </div>

      {ageBand && (
        <div className="flex flex-col gap-2">
          <h2 className="text-[17px] font-semibold">Your goal</h2>
          <div className="flex flex-wrap gap-2">
            {GOALS.map((g) => (
              <Chip key={g} type="button" selected={goal === g} onClick={() => pickGoal(g)}>
                {g}
              </Chip>
            ))}
          </div>
          <input type="hidden" name="goal" value={goal ?? ""} />
        </div>
      )}
    </form>
  );
}
