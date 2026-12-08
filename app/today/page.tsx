import { redirect } from "next/navigation";
import { getTesterToken } from "@/lib/auth";
import {
  getTesterByToken,
  listMealsForDate,
  getDayStatus,
  listActivitiesForDate,
} from "@/lib/data";
import { todayIST, dayOfTestFor, isBeforeStartFor } from "@/lib/date";
import { formatLongDate } from "@/lib/format";
import { SLOTS } from "@/lib/slots";
import { Screen } from "@/components/ui/Screen";
import { Card } from "@/components/ui/Card";
import { Label } from "@/components/ui/Label";
import { AlphaBadge } from "@/components/ui/AlphaBadge";
import { MealSlotCard } from "@/components/MealSlotCard";
import { WaterCard } from "@/components/WaterCard";
import { ActivityCard } from "@/components/ActivityCard";
import { FinishDayButton } from "@/components/FinishDayButton";
import Link from "next/link";

export default async function TodayPage() {
  const token = await getTesterToken();
  if (!token) redirect("/link-needed");
  const tester = await getTesterByToken(token);
  if (!tester) redirect("/link-needed");
  if (tester.status === "paused") redirect("/paused");
  if (!tester.goal) redirect("/setup");

  const today = todayIST();
  const day = dayOfTestFor(tester.startDate, today);
  const beforeStart = isBeforeStartFor(tester.startDate, today);
  const meals = await listMealsForDate(tester.id, today);
  const dayStatus = await getDayStatus(tester.id, today);
  const todaysActivities = await listActivitiesForDate(tester.id, today);
  const targets = tester.targets as Record<string, number> | null;

  return (
    <Screen>
      <div className="flex items-center justify-between pt-2">
        <div>
          <p className="text-[15px] text-ink-2">{formatLongDate(today)}</p>
          <h1 className="text-[26px] font-bold tracking-[-0.5px]">Today</h1>
        </div>
        <div className="flex flex-col items-end gap-1">
          <AlphaBadge />
          {!beforeStart && (
            <span className="text-[13px] text-ink-2">Day {day} of 7</span>
          )}
        </div>
      </div>

      {beforeStart && (
        <Card className="bg-amber-tint border-none">
          <p className="text-[15px] text-ink">
            Your 7 days start on {tester.startDate ? formatLongDate(tester.startDate) : "your start date"}.
            You can try a photo now to get used to it.
          </p>
        </Card>
      )}

      <div className="flex flex-col gap-3">
        {SLOTS.map((slot) => (
          <MealSlotCard
            key={slot.slug}
            slotLabel={slot.label}
            slotSlug={slot.slug}
            meals={meals.filter((m) => m.slot === slot.slug)}
          />
        ))}
      </div>

      <WaterCard
        initialWaterMl={dayStatus?.waterMl ?? 0}
        targetWaterMl={targets?.water_ml ?? 2000}
      />

      <ActivityCard
        initialActivities={todaysActivities.map((a) => ({
          id: a.id,
          type: a.type,
          minutes: a.minutes,
          intensity: a.intensity,
          kcalBurned: a.kcalBurned,
          isRough: a.isRough,
        }))}
      />

      <Card>
        <div className="flex items-center justify-between mb-1">
          <Label>Report</Label>
          <FinishDayButton />
        </div>
        <p className="text-[15px] text-ink-2 mb-2">Your report is ready at 9:30 PM.</p>
        <Link href="/report" className="text-[15px] text-green font-semibold underline">
          View report
        </Link>
      </Card>
    </Screen>
  );
}
