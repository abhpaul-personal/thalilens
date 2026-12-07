"use client";

import { useState, useTransition } from "react";
import { Card } from "@/components/ui/Card";
import { Label } from "@/components/ui/Label";
import clsx from "@/lib/clsx";
import { adjustWaterAction } from "@/app/today/actions";

const GLASS_ML = 250;
const GLASS_COUNT = 8;

export function WaterCard({
  initialWaterMl,
  targetWaterMl,
}: {
  initialWaterMl: number;
  targetWaterMl: number;
}) {
  const [waterMl, setWaterMl] = useState(initialWaterMl);
  const [isPending, startTransition] = useTransition();
  const glasses = Math.round(waterMl / GLASS_ML);

  function adjust(delta: number) {
    setWaterMl((prev) => Math.max(0, prev + delta * GLASS_ML));
    startTransition(async () => {
      const { waterMl: confirmed } = await adjustWaterAction(delta);
      setWaterMl(confirmed);
    });
  }

  return (
    <Card>
      <div className="flex items-center justify-between mb-2">
        <Label>Water</Label>
        <span className="text-[13px] text-ink-2">
          {(waterMl / 1000).toFixed(2)} L of {(targetWaterMl / 1000).toFixed(1)} L
        </span>
      </div>
      <div className="grid grid-cols-4 gap-2 mb-3">
        {Array.from({ length: GLASS_COUNT }).map((_, i) => (
          <div
            key={i}
            className={clsx(
              "h-10 rounded-lg border border-line",
              i < glasses ? "bg-water" : "bg-transparent"
            )}
          />
        ))}
      </div>
      <div className="flex items-center justify-center gap-4 mb-2">
        <button
          type="button"
          disabled={isPending || waterMl <= 0}
          onClick={() => adjust(-1)}
          className="rounded-full border-2 border-green text-green font-bold text-[20px] w-11 h-11 disabled:opacity-40"
        >
          −
        </button>
        <span className="text-[17px] font-semibold">{glasses} glasses</span>
        <button
          type="button"
          disabled={isPending}
          onClick={() => adjust(1)}
          className="rounded-full bg-green text-white font-bold text-[20px] w-11 h-11"
        >
          +
        </button>
      </div>
      <p className="text-[13px] text-ink-2">
        Tea, coffee, chaas and juice go under Drinks.
      </p>
    </Card>
  );
}
