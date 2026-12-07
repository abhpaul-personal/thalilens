import { notFound } from "next/navigation";
import {
  getTesterByCode,
  listMealsForDate,
  listRefillsForMeal,
  getDayStatus,
  listActivitiesForDate,
} from "@/lib/data";
import { Card } from "@/components/ui/Card";
import { Label } from "@/components/ui/Label";

export const dynamic = "force-dynamic";

// Read-only, admin-only (protected by middleware's /admin prefix check).
// Temporary: superseded by A3 Tester detail in B4.
export default async function AdminDebugPage({
  params,
}: {
  params: Promise<{ testerCode: string; date: string }>;
}) {
  const { testerCode, date } = await params;
  const tester = await getTesterByCode(testerCode);
  if (!tester) notFound();

  const meals = await listMealsForDate(tester.id, date);
  const mealsWithRefills = await Promise.all(
    meals.map(async (meal) => ({
      meal,
      refills: await listRefillsForMeal(meal.id),
    }))
  );
  const dayStatus = await getDayStatus(tester.id, date);
  const dayActivities = await listActivitiesForDate(tester.id, date);

  return (
    <main className="min-h-screen bg-bg">
      <div className="max-w-3xl mx-auto px-6 py-8 flex flex-col gap-6">
        <div>
          <Label>Admin debug (temporary — superseded by A3 in B4)</Label>
          <h1 className="text-[26px] font-bold tracking-[-0.5px]">
            {tester.code} — {tester.firstName} — {date}
          </h1>
        </div>

        <Card>
          <h2 className="text-[17px] font-semibold mb-3">Not-sent flags</h2>
          {dayStatus ? (
            <ul className="text-[15px] flex flex-col gap-1">
              <li>water_not_sent: {String(dayStatus.waterNotSent)}</li>
              <li>activity_not_sent: {String(dayStatus.activityNotSent)}</li>
              <li>water_ml: {dayStatus.waterMl}</li>
            </ul>
          ) : (
            <p className="text-[15px] text-ink-2">No day_status row for this date yet.</p>
          )}
        </Card>

        <Card>
          <h2 className="text-[17px] font-semibold mb-3">Activities</h2>
          {dayActivities.length === 0 ? (
            <p className="text-[15px] text-ink-2">None logged.</p>
          ) : (
            <ul className="text-[15px] flex flex-col gap-1">
              {dayActivities.map((a) => (
                <li key={a.id}>
                  {a.type}, {a.minutes} min, {a.intensity} — {a.kcalBurned} kcal
                  {a.isRough ? " (rough)" : ""}
                  {a.steps ? `, ${a.steps} steps` : ""}
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <h2 className="text-[17px] font-semibold mb-3">Meals</h2>
          {mealsWithRefills.length === 0 ? (
            <p className="text-[15px] text-ink-2">None logged.</p>
          ) : (
            <div className="flex flex-col gap-4">
              {mealsWithRefills.map(({ meal, refills }) => (
                <div key={meal.id} className="border-b border-line pb-4 last:border-0">
                  <p className="text-[15px] font-semibold">
                    {meal.slot} ({meal.entryType}
                    {meal.isPractice ? ", practice" : ""}
                    {meal.corrected ? ", corrected" : ""})
                  </p>
                  <p className="text-[14px] text-ink-2 mt-1">
                    Current: {meal.kcalLow}–{meal.kcalHigh} kcal (best {meal.kcalBest}), confidence{" "}
                    {meal.confidence}
                  </p>
                  <p className="text-[14px] text-ink-2">
                    Initial estimate: {meal.initialEstimate.calories_range[0]}–
                    {meal.initialEstimate.calories_range[1]} kcal (best{" "}
                    {meal.initialEstimate.calories_best})
                  </p>
                  <p className="text-[14px] text-ink-2">
                    Items: {meal.items.map((i) => `${i.name} (${i.portion})`).join(", ")}
                  </p>
                  {refills.length > 0 && (
                    <div className="mt-2">
                      <p className="text-[13px] text-label uppercase font-bold">Refills</p>
                      <ul className="text-[14px] text-ink-2 flex flex-col gap-1">
                        {refills.map((r) => (
                          <li key={r.id}>
                            {r.text}: {r.kcalLowBefore}–{r.kcalHighBefore} →{" "}
                            {r.kcalLowAfter}–{r.kcalHighAfter} kcal
                            {r.isLate ? " (late)" : ""}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </main>
  );
}
