import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getTesterToken } from "@/lib/auth";
import { getTesterByToken, listMealsForDateRange } from "@/lib/data";
import { addDaysIST, todayIST } from "@/lib/date";
import { SLOTS } from "@/lib/slots";
import { Screen } from "@/components/ui/Screen";
import { Card } from "@/components/ui/Card";
import { Label } from "@/components/ui/Label";
import Link from "next/link";

export default async function WeekSummaryPage() {
  const token = await getTesterToken();
  if (!token) redirect("/link-needed");
  const tester = await getTesterByToken(token);
  if (!tester) redirect("/link-needed");
  if (tester.status === "paused") redirect("/paused");
  if (!tester.startDate) redirect("/today");

  const weekEnd = addDaysIST(tester.startDate, 6);
  if (todayIST() <= weekEnd) redirect("/today");

  const meals = await listMealsForDateRange(tester.id, tester.startDate, weekEnd);
  const loggedDays = new Set(meals.map((m) => m.date)).size;

  const totalKcal = meals.reduce((sum, m) => sum + m.kcalBest, 0);
  const totalProtein = meals.reduce((sum, m) => sum + (m.proteinLow + m.proteinHigh) / 2, 0);
  const avgKcal = loggedDays > 0 ? Math.round(totalKcal / loggedDays / 50) * 50 : 0;
  const avgProtein = loggedDays > 0 ? Math.round(totalProtein / loggedDays) : 0;

  const slotCounts = SLOTS.map((s) => ({
    slot: s,
    count: new Set(meals.filter((m) => m.slot === s.slug).map((m) => m.date)).size,
  }));
  const best = slotCounts.reduce((max, s) => (s.count > max.count ? s : max), slotCounts[0]);
  const weakest = slotCounts.reduce((min, s) => (s.count < min.count ? s : min), slotCounts[0]);

  return (
    <Screen>
      <Link href="/report" className="flex items-center gap-1 text-[13px] text-ink-2">
        <ArrowLeft size={16} />
        Back
      </Link>
      <div>
        <Label>Your 7 days</Label>
        <h1 className="text-[26px] font-bold tracking-[-0.5px]">Week summary</h1>
      </div>

      <Card>
        <p className="text-[34px] font-bold text-green leading-none">about {avgKcal} kcal</p>
        <p className="text-[13px] text-ink-2 mb-3">average per day logged</p>
        <div className="flex justify-between text-[15px] text-ink-2">
          <span>Average protein</span>
          <span className="font-semibold text-ink">{avgProtein} g</span>
        </div>
        <div className="flex justify-between text-[15px] text-ink-2">
          <span>Days logged</span>
          <span className="font-semibold text-ink">{loggedDays} of 7</span>
        </div>
      </Card>

      <Card>
        <Label className="mb-2">Meals</Label>
        <p className="text-[15px]">
          Best logged: <span className="font-semibold">{best.slot.label}</span> ({best.count} of 7 days)
        </p>
        <p className="text-[15px]">
          Weakest: <span className="font-semibold">{weakest.slot.label}</span> ({weakest.count} of 7 days)
        </p>
      </Card>

      <Link href="/today" className="text-[15px] text-green font-semibold underline self-start">
        Back to Today
      </Link>
    </Screen>
  );
}
