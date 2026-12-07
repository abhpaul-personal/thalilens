"use client";

import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import { Label } from "@/components/ui/Label";
import { ACTIVITY_TYPES, INTENSITIES, TYPO_FLAG_MINUTES_PER_DAY, stepsToMinutes } from "@/lib/met";
import { addActivityAction } from "@/app/today/actions";

type ActivityEntry = {
  id: string;
  type: string;
  minutes: number;
  intensity: string;
  kcalBurned: number;
  isRough: boolean;
};

export function ActivityCard({ initialActivities }: { initialActivities: ActivityEntry[] }) {
  const [activityList, setActivityList] = useState(initialActivities);
  const [type, setType] = useState<string | null>(null);
  const [minutes, setMinutes] = useState("");
  const [intensity, setIntensity] = useState<string>("Moderate");
  const [steps, setSteps] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const totalMinutesToday = activityList.reduce((sum, a) => sum + a.minutes, 0);

  function handleSteps(value: string) {
    setSteps(value);
    const n = Number(value);
    if (value.trim() && !Number.isNaN(n)) {
      setMinutes(String(Math.round(stepsToMinutes(n))));
    }
  }

  async function handleAdd() {
    const minutesNum = Number(minutes);
    if (!type || !minutesNum || minutesNum <= 0 || busy) return;
    setBusy(true);
    setError(null);
    try {
      const { activity } = await addActivityAction({
        type,
        minutes: minutesNum,
        intensity,
        steps: steps.trim() ? Number(steps) : null,
      });
      setActivityList((prev) => [
        ...prev,
        {
          id: activity.id,
          type: activity.type,
          minutes: activity.minutes,
          intensity: activity.intensity,
          kcalBurned: activity.kcalBurned,
          isRough: activity.isRough,
        },
      ]);
      setType(null);
      setMinutes("");
      setSteps("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save that activity. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="flex flex-col gap-3">
      <Label>Activity</Label>

      {activityList.length === 0 ? (
        <p className="text-[15px] text-ink-2">No activity logged yet today.</p>
      ) : (
        <div className="flex flex-col gap-1">
          {activityList.map((a) => (
            <div key={a.id} className="flex justify-between text-[14px] text-ink-2">
              <span>
                {a.type}, {a.minutes} min, {a.intensity}
              </span>
              <span>
                {a.kcalBurned} kcal{a.isRough ? " (rough)" : ""}
              </span>
            </div>
          ))}
        </div>
      )}

      {totalMinutesToday > TYPO_FLAG_MINUTES_PER_DAY && (
        <p className="text-[13px] text-alert">
          That&apos;s over {TYPO_FLAG_MINUTES_PER_DAY} minutes of activity today — worth double-checking
          it&apos;s not a typo.
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        {ACTIVITY_TYPES.map((t) => (
          <Chip key={t} type="button" selected={type === t} onClick={() => setType(t)}>
            {t}
          </Chip>
        ))}
      </div>

      <div className="flex gap-2">
        <input
          type="number"
          value={minutes}
          onChange={(e) => setMinutes(e.target.value)}
          placeholder="Minutes"
          className="flex-1 bg-bg border border-line rounded-[12px] px-3 py-2 text-[15px]"
        />
        <input
          type="number"
          value={steps}
          onChange={(e) => handleSteps(e.target.value)}
          placeholder="Steps (optional)"
          className="flex-1 bg-bg border border-line rounded-[12px] px-3 py-2 text-[15px]"
        />
      </div>

      <div className="flex gap-2">
        {INTENSITIES.map((level) => (
          <Chip
            key={level}
            type="button"
            selected={intensity === level}
            onClick={() => setIntensity(level)}
          >
            {level}
          </Chip>
        ))}
      </div>

      <button
        type="button"
        disabled={!type || !minutes || busy}
        onClick={handleAdd}
        className="rounded-full bg-green text-white font-semibold py-2.5 disabled:opacity-50"
      >
        Add activity
      </button>
      {error && <p className="text-[14px] text-alert">{error}</p>}
    </Card>
  );
}
