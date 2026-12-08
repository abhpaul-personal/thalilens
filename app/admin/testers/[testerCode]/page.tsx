import { notFound } from "next/navigation";
import Link from "next/link";
import {
  getTesterByCode,
  listAllMealsForTester,
  listRefillsForMeal,
  listSpotChecksForTester,
  getDayStatus,
  getSignupForTester,
} from "@/lib/data";
import { todayIST } from "@/lib/date";
import { Card } from "@/components/ui/Card";
import { Label } from "@/components/ui/Label";
import { AdminMealRow } from "@/components/admin/AdminMealRow";
import { AdminLogMealForm } from "@/components/admin/AdminLogMealForm";
import { AdminWaterActivityForm } from "@/components/admin/AdminWaterActivityForm";
import { EditTesterDetailsForm } from "@/components/admin/EditTesterDetailsForm";

export const dynamic = "force-dynamic";

function gapPct(reference: number, best: number): number {
  if (best === 0) return 0;
  return ((reference - best) / best) * 100;
}

function median(nums: number[]): number {
  if (nums.length === 0) return 0;
  const sorted = [...nums].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

export default async function AdminTesterDetailPage({
  params,
}: {
  params: Promise<{ testerCode: string }>;
}) {
  const { testerCode } = await params;
  const tester = await getTesterByCode(testerCode);
  if (!tester) notFound();

  const signup = await getSignupForTester(tester.id);
  const meals = await listAllMealsForTester(tester.id);
  const mealsWithRefills = await Promise.all(
    meals.map(async (meal) => ({ meal, refills: await listRefillsForMeal(meal.id) }))
  );
  const spotChecks = await listSpotChecksForTester(tester.id);
  const today = todayIST();
  const todayStatus = await getDayStatus(tester.id, today);

  const mealById = new Map(meals.map((m) => [m.id, m]));
  const checksAgainstCurrent = spotChecks
    .map((c) => {
      const meal = mealById.get(c.mealId);
      if (!meal) return null;
      return {
        inside: c.referenceKcal >= meal.kcalLow && c.referenceKcal <= meal.kcalHigh,
        gap: gapPct(c.referenceKcal, meal.kcalBest),
      };
    })
    .filter((c): c is { inside: boolean; gap: number } => c !== null);

  const insideSharePct =
    checksAgainstCurrent.length > 0
      ? Math.round(
          (checksAgainstCurrent.filter((c) => c.inside).length / checksAgainstCurrent.length) * 100
        )
      : null;
  const medianGap =
    checksAgainstCurrent.length > 0 ? Math.round(median(checksAgainstCurrent.map((c) => c.gap))) : null;

  return (
    <main className="min-h-screen bg-bg">
      <div className="max-w-3xl mx-auto px-6 py-8 flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <div>
            <Label>Admin · A3</Label>
            <h1 className="text-[26px] font-bold tracking-[-0.5px]">
              {tester.code} — {tester.firstName}
            </h1>
          </div>
          <Link href="/admin/board" className="text-[13px] text-green font-semibold underline">
            Board
          </Link>
        </div>

        <Card>
          <h2 className="text-[17px] font-semibold mb-3">Sign-up details</h2>
          <EditTesterDetailsForm
            testerId={tester.id}
            initial={{
              firstName: signup?.firstName ?? tester.firstName,
              whatsappNumber: signup?.whatsappNumber ?? "",
              city: signup?.city ?? "",
              ageBand: signup?.ageBand ?? tester.ageBand,
              phoneType: signup?.phoneType ?? null,
              homeFood: signup?.homeFood ?? null,
              availability: signup?.availability ?? null,
              howHeard: signup?.howHeard ?? "",
              referredBy: signup?.referredBy ?? "",
              startDate: tester.startDate ?? "",
              adminEditedAt: signup?.adminEditedAt ?? null,
            }}
          />
        </Card>

        <Card>
          <h2 className="text-[17px] font-semibold mb-2">Today ({today})</h2>
          {todayStatus ? (
            <ul className="text-[15px] flex flex-col gap-1">
              <li>water_ml: {todayStatus.waterMl}</li>
              <li>water_not_sent: {String(todayStatus.waterNotSent)}</li>
              <li>activity_not_sent: {String(todayStatus.activityNotSent)}</li>
              <li>report_viewed: {todayStatus.reportViewedAt ? "yes" : "no"}</li>
            </ul>
          ) : (
            <p className="text-[15px] text-ink-2">No day_status row yet for today.</p>
          )}
        </Card>

        {insideSharePct !== null && (
          <Card>
            <h2 className="text-[17px] font-semibold mb-2">Spot check accuracy (vs current estimate)</h2>
            <p className="text-[15px] text-ink-2">
              {insideSharePct}% of reference values fall inside the estimated range. Median gap{" "}
              {medianGap! >= 0 ? "+" : ""}
              {medianGap}% ({medianGap! > 0 ? "estimates lean high" : medianGap! < 0 ? "estimates lean low" : "no lean"}).
            </p>
            <p className="text-[12px] text-ink-2 mt-1">
              Across all testers, this rolls up into A6 once built in B5.
            </p>
          </Card>
        )}

        <Card>
          <h2 className="text-[17px] font-semibold mb-3">Log for this tester</h2>
          <AdminLogMealForm testerCode={tester.code} defaultDate={today} />
        </Card>

        <Card>
          <h2 className="text-[17px] font-semibold mb-3">Water and activity for this tester</h2>
          <AdminWaterActivityForm testerCode={tester.code} defaultDate={today} />
        </Card>

        <Card>
          <h2 className="text-[17px] font-semibold mb-3">Meals</h2>
          {mealsWithRefills.length === 0 ? (
            <p className="text-[15px] text-ink-2">None logged.</p>
          ) : (
            <div className="flex flex-col gap-4">
              {mealsWithRefills.map(({ meal, refills }) => (
                <AdminMealRow
                  key={meal.id}
                  testerCode={tester.code}
                  meal={meal}
                  refills={refills}
                  spotChecks={spotChecks.filter((c) => c.mealId === meal.id)}
                />
              ))}
            </div>
          )}
        </Card>
      </div>
    </main>
  );
}
