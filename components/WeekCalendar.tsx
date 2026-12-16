"use client";

import { useState } from "react";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { Label } from "@/components/ui/Label";
import type { WeekTile } from "@/lib/week";

const DOT_COLOR: Record<WeekTile["dots"][number]["state"], string> = {
  logged: "bg-[#0F6E56]",
  "logged-late": "bg-[#BA7517]",
  skipped: "bg-transparent",
  missed: "bg-transparent border border-[#4A5650]",
  "not-yet": "bg-transparent border border-dashed border-[#4A5650]",
};

function Dot({ state }: { state: WeekTile["dots"][number]["state"] }) {
  if (state === "skipped") {
    return <span className="inline-block w-[6px] h-[1.5px] bg-ink-2 rounded-full" />;
  }
  return <span className={`inline-block w-[6px] h-[6px] rounded-full ${DOT_COLOR[state]}`} />;
}

export function WeekCalendar({
  tiles,
  dayLabel,
  dateRangeLabel,
  title,
  targets,
  reportBasePath,
}: {
  tiles: WeekTile[];
  dayLabel: string;
  dateRangeLabel: string;
  title: string;
  targets: { calories: number; protein_g: number };
  // Lets admin (A7) point tile taps at its own date-filtered page instead
  // of the tester-only /report route. Defaults to the tester's own report.
  // A plain path, not a callback — a function prop can't cross the
  // server/client boundary (this is a "use client" component).
  reportBasePath?: string;
}) {
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const selected = tiles.find((t) => t.date === selectedDate) ?? null;

  return (
    <Card>
      <div className="flex items-start justify-between mb-1">
        <div>
          <Label>{title}</Label>
          <p className="text-[13px] text-ink-2">
            {dayLabel} · {dateRangeLabel}
          </p>
        </div>
      </div>

      <div className="flex justify-between gap-1 mt-3">
        {tiles.map((tile) => (
          <button
            key={tile.date}
            type="button"
            disabled={tile.isFuture}
            onClick={() => setSelectedDate(tile.date === selectedDate ? null : tile.date)}
            className={`flex flex-col items-center gap-1 flex-1 py-2 rounded-[14px] ${
              tile.isFuture ? "opacity-40" : ""
            } ${selected?.date === tile.date ? "bg-green-tint" : ""}`}
          >
            <span className="text-[11px] text-ink-2">{tile.weekday}</span>
            <span className="text-[13px] font-semibold">{tile.dayOfMonth}</span>
            <span className="text-[12px] font-semibold text-green">
              {tile.headline === "fast"
                ? "Fast"
                : tile.headline === "today"
                  ? "Today"
                  : tile.headline === "future"
                    ? "—"
                    : `${tile.kcal}`}
            </span>
            <span className="flex gap-[3px]">
              {tile.dots.map((d) => (
                <Dot key={d.slug} state={d.state} />
              ))}
            </span>
          </button>
        ))}
      </div>

      {selected && !selected.isFuture && (
        <div className="mt-4 pt-3 border-t border-line flex flex-col gap-2">
          <div className="flex justify-between text-[14px]">
            <span>Calories</span>
            <span className="text-ink-2">
              {selected.kcal} of {targets.calories} kcal
            </span>
          </div>
          <div className="flex justify-between text-[14px]">
            <span>Protein</span>
            <span className="text-ink-2">
              {selected.protein} of {targets.protein_g} g
            </span>
          </div>
          <p className="text-[14px] text-ink-2">{selected.summaryLine}</p>
          <Link
            href={`${reportBasePath ?? "/report"}?date=${selected.date}`}
            className="text-[14px] text-green font-semibold underline self-start"
          >
            Open report
          </Link>
        </div>
      )}
    </Card>
  );
}
