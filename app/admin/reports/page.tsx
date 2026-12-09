import Link from "next/link";
import {
  listTesters,
  listMealsForDate,
  listActivitiesForDate,
  getDayStatus,
  listSkippedMealsForDate,
} from "@/lib/data";
import { todayIST, addDaysIST } from "@/lib/date";
import { computeTargets } from "@/lib/targets";
import { computeDailyReport } from "@/lib/report";
import { getWeekCalendarData } from "@/lib/week";
import { Card } from "@/components/ui/Card";
import { Label } from "@/components/ui/Label";
import { ReportView } from "@/components/ReportView";
import { WeekCalendar } from "@/components/WeekCalendar";

export const dynamic = "force-dynamic";

export default async function AdminReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  const { date: rawDate } = await searchParams;
  const today = todayIST();
  const date = rawDate && /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : today;

  const testers = await listTesters();

  const reports = await Promise.all(
    testers.map(async (t) => {
      const targets =
        (t.targets as { calories: number; protein_g: number; fibre_g: number; water_ml: number } | null) ??
        computeTargets(t.sex, t.goal);
      const [meals, activities, yesterdayActivities, dayStatus, skippedMeals] = await Promise.all([
        listMealsForDate(t.id, date),
        listActivitiesForDate(t.id, date),
        listActivitiesForDate(t.id, addDaysIST(date, -1)),
        getDayStatus(t.id, date),
        listSkippedMealsForDate(t.id, date),
      ]);
      const report = computeDailyReport({
        date,
        meals,
        skippedMeals,
        isFasting: Boolean(dayStatus?.isFasting),
        burnedKcal: activities.reduce((sum, a) => sum + a.kcalBurned, 0),
        waterMl: dayStatus?.waterMl ?? 0,
        targets,
        hasActivityToday: activities.length > 0,
        hasActivityYesterday: yesterdayActivities.length > 0,
      });
      const weekData = await getWeekCalendarData(t);
      return { tester: t, report, viewed: Boolean(dayStatus?.reportViewedAt), weekData, targets };
    })
  );

  const prevDate = addDaysIST(date, -1);
  const nextDate = addDaysIST(date, 1);
  const hasNext = nextDate <= today;

  return (
    <main className="min-h-screen bg-bg">
      <div className="max-w-2xl mx-auto px-6 py-8 flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <div>
            <Label>Admin · A7</Label>
            <h1 className="text-[26px] font-bold tracking-[-0.5px]">Tester reports</h1>
          </div>
          <Link href="/admin" className="text-[13px] text-green font-semibold underline">
            Testers
          </Link>
        </div>

        <Card>
          <form method="GET" className="flex items-end gap-3">
            <div className="flex flex-col gap-1">
              <label className="text-[13px] text-ink-2">Date</label>
              <input
                type="date"
                name="date"
                defaultValue={date}
                className="bg-bg border border-line rounded-[12px] px-3 py-2 text-[15px]"
              />
            </div>
            <button
              type="submit"
              className="rounded-full border-2 border-green text-green font-semibold text-[14px] px-4 py-2"
            >
              Filter
            </button>
          </form>
          <div className="flex justify-between mt-3">
            <Link href={`/admin/reports?date=${prevDate}`} className="text-[14px] text-green font-semibold underline">
              ‹ Previous day
            </Link>
            {hasNext && (
              <Link href={`/admin/reports?date=${nextDate}`} className="text-[14px] text-green font-semibold underline">
                Next day ›
              </Link>
            )}
          </div>
        </Card>

        {reports.map(({ tester, report, viewed, weekData, targets }) => (
          <div key={tester.id} className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <h2 className="text-[17px] font-bold">
                {tester.code} — {tester.firstName}
              </h2>
              <span className={`text-[13px] font-semibold ${viewed ? "text-ink-2" : "text-alert"}`}>
                {viewed ? "Viewed" : "Not yet opened"}
              </span>
            </div>
            {weekData && (
              <WeekCalendar
                tiles={weekData.tiles}
                practiceTiles={weekData.practiceTiles}
                dayLabel={weekData.dayLabel}
                dateRangeLabel={weekData.dateRangeLabel}
                title={weekData.title}
                targets={targets}
                todayReportUnlocked={true}
                showWeekSummaryLink={false}
                reportHref={(d) => `/admin/reports?date=${d}`}
              />
            )}
            <ReportView report={report} testerFirstName={tester.firstName} showShare={false} />
          </div>
        ))}
      </div>
    </main>
  );
}
