import { redirect } from "next/navigation";
import { getTesterToken } from "@/lib/auth";
import { getTesterByToken, listMealsForDate } from "@/lib/data";
import { todayIST, dayOfTest, isBeforeTestStart, testStartDate } from "@/lib/date";
import { formatLongDate } from "@/lib/format";
import { SLOTS } from "@/lib/slots";
import { Screen } from "@/components/ui/Screen";
import { Card } from "@/components/ui/Card";
import { Label } from "@/components/ui/Label";
import { AlphaBadge } from "@/components/ui/AlphaBadge";
import { MealSlotCard } from "@/components/MealSlotCard";

export default async function TodayPage() {
  const token = await getTesterToken();
  if (!token) redirect("/link-needed");
  const tester = await getTesterByToken(token);
  if (!tester) redirect("/link-needed");
  if (tester.status === "paused") redirect("/paused");
  if (!tester.goal) redirect("/setup");

  const today = todayIST();
  const day = dayOfTest(today);
  const beforeStart = isBeforeTestStart(today);
  const meals = await listMealsForDate(tester.id, today);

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
            The test starts on {formatLongDate(testStartDate())}. You can try
            a photo now to get used to it.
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

      <Card>
        <Label className="mb-2">Water</Label>
        <div className="grid grid-cols-4 gap-2 mb-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="h-10 rounded-lg border border-line bg-transparent"
            />
          ))}
        </div>
        <p className="text-[13px] text-ink-2">Each tap adds one glass, 250 ml.</p>
      </Card>

      <Card>
        <Label className="mb-2">Activity</Label>
        <p className="text-[15px] text-ink-2">No activity logged yet today.</p>
      </Card>

      <Card>
        <Label className="mb-1">Report</Label>
        <p className="text-[15px] text-ink-2">Your report is ready at 9:30 PM</p>
      </Card>
    </Screen>
  );
}
