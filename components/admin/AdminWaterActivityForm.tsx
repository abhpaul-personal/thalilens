"use client";

import { useState } from "react";
import { ACTIVITY_TYPES, INTENSITIES } from "@/lib/met";
import { adminAdjustWaterAction, adminAddActivityAction } from "@/app/admin/testers/[testerCode]/actions";

export function AdminWaterActivityForm({
  testerCode,
  defaultDate,
}: {
  testerCode: string;
  defaultDate: string;
}) {
  const [date, setDate] = useState(defaultDate);
  const [glasses, setGlasses] = useState("1");
  const [type, setType] = useState(ACTIVITY_TYPES[0]);
  const [minutes, setMinutes] = useState("");
  const [intensity, setIntensity] = useState<string>("Moderate");
  const [steps, setSteps] = useState("");
  const [status, setStatus] = useState<string | null>(null);

  async function addWater() {
    const n = Number(glasses);
    if (!n) return;
    await adminAdjustWaterAction({ testerCode, date, deltaMl: n * 250 });
    setStatus("Water logged.");
  }

  async function addActivity() {
    const minutesNum = Number(minutes);
    if (!minutesNum) return;
    await adminAddActivityAction({
      testerCode,
      date,
      type,
      minutes: minutesNum,
      intensity,
      steps: steps.trim() ? Number(steps) : null,
    });
    setMinutes("");
    setSteps("");
    setStatus("Activity logged.");
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <label className="text-[13px] text-ink-2">Date</label>
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="bg-bg border border-line rounded-[12px] px-3 py-2 text-[15px] w-40"
        />
      </div>

      <div className="flex gap-2 items-end">
        <input
          type="number"
          value={glasses}
          onChange={(e) => setGlasses(e.target.value)}
          className="w-20 bg-bg border border-line rounded-[12px] px-3 py-2 text-[15px]"
        />
        <button
          type="button"
          onClick={addWater}
          className="rounded-full bg-green text-white font-semibold text-[13px] px-3 py-2"
        >
          Add glasses of water
        </button>
      </div>

      <div className="flex flex-wrap gap-2 items-end">
        <select
          value={type}
          onChange={(e) => setType(e.target.value)}
          className="bg-bg border border-line rounded-[12px] px-3 py-2 text-[14px]"
        >
          {ACTIVITY_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
        <input
          type="number"
          value={minutes}
          onChange={(e) => setMinutes(e.target.value)}
          placeholder="Minutes"
          className="w-24 bg-bg border border-line rounded-[12px] px-3 py-2 text-[14px]"
        />
        <input
          type="number"
          value={steps}
          onChange={(e) => setSteps(e.target.value)}
          placeholder="Steps (optional)"
          className="w-28 bg-bg border border-line rounded-[12px] px-3 py-2 text-[14px]"
        />
        <select
          value={intensity}
          onChange={(e) => setIntensity(e.target.value)}
          className="bg-bg border border-line rounded-[12px] px-3 py-2 text-[14px]"
        >
          {INTENSITIES.map((i) => (
            <option key={i} value={i}>
              {i}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={addActivity}
          className="rounded-full bg-green text-white font-semibold text-[13px] px-3 py-2"
        >
          Add activity
        </button>
      </div>
      {status && <p className="text-[13px] text-ink-2">{status}</p>}
      <p className="text-[12px] text-ink-2">
        Note: water is a running daily total, not a per-entry log, so an admin-added glass can&apos;t be
        marked separately from the tester&apos;s own. Activities and meals logged here are marked
        &quot;logged by admin&quot;.
      </p>
    </div>
  );
}
